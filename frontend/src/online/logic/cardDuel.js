// Minigame Ghép Thẻ Đối Kháng 2 người — luật "Lật cặp" (docs/specs/T35.md mục 1–2 & mục 8 đã chốt).
// Logic thuần: không import bộ bài, firebase, react hay three. Bộ bài truyền vào qua tham số `cards`.
// Bố cục sinh tất định từ match.seed → mọi client cùng thấy một bàn; trạng thái = chơi lại toàn bộ nước đi.
import { createRng } from './bots.js';
import { nameKey } from './names.js';
import { rosterOf } from './matchMachine.js';

export const DUEL_PAIRS = 6; // mục 8 Q2: lưới 3×4 (= MATCH_TYPES.duel.maxScore)
export const DUEL_CARDS = DUEL_PAIRS * 2; // 12
export const DUEL_TURN_MS = 20000;
export const DUEL_REVEAL_MS = 1200;
/** Lá không dùng trong trò đối kháng (mục 8 Q5: "Nhà tù Côn Đảo"). */
export const DUEL_EXCLUDED_IDS = Object.freeze(['do-0']);

/** @typedef {{ n:number, by:string, a?:number, b?:number, pass?:true, at:number }} DuelMove */

const num = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Xáo Fisher–Yates tại chỗ bằng rng. */
function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

/**
 * Bể lá dùng được: type === 'thuong', không thuộc DUEL_EXCLUDED_IDS, bỏ trùng tên (giữ lá đầu theo thứ tự mảng).
 * @param {Array<{id:string, name:string, type:string}>} cards
 */
export function duelPool(cards) {
  const out = [];
  const seen = new Set();
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card !== 'object' || card.type !== 'thuong') continue;
    if (typeof card.id !== 'string' || !card.id || DUEL_EXCLUDED_IDS.includes(card.id)) continue;
    const key = nameKey(card.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(card);
  }
  return out;
}

/**
 * Bố cục tất định: rng = createRng(seed); xáo bể lá → lấy 6 lá → nhân đôi → xáo 12 vị trí.
 * @returns {string[]} 12 cardId
 */
export function buildDuelLayout(seed, cards) {
  const rng = createRng(seed);
  const picked = shuffle(duelPool(cards).slice(), rng).slice(0, DUEL_PAIRS);
  const ids = [];
  for (const c of picked) ids.push(c.id, c.id);
  return shuffle(ids, rng);
}

/** @param {string[]} roster 2 uid sắp theo j @param {number} seed @returns {string} uid đi trước */
export function firstTurn(roster, seed) {
  const list = Array.isArray(roster) ? roster : [];
  const parity = Math.abs(Math.floor(num(Number(seed)))) % 2;
  return list[parity] ?? list[0] ?? null;
}

/** Roster của trận sắp theo j tăng (hòa thì uid) — thứ tự dùng cho firstTurn. */
export function duelRoster(m) {
  const players = m && m.players && typeof m.players === 'object' ? m.players : {};
  return rosterOf(m).sort((a, b) => {
    const ja = num(players[a]?.j, Infinity);
    const jb = num(players[b]?.j, Infinity);
    if (ja !== jb) return ja < jb ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

/** Danh sách nước đi (mảng hoặc object RTDB moves/{n}) sắp theo n tăng (ổn định). */
export function movesList(moves) {
  const raw = Array.isArray(moves) ? moves : moves && typeof moves === 'object' ? Object.values(moves) : [];
  return raw
    .filter((mv) => mv && typeof mv === 'object')
    .map((mv, i) => ({ mv, i }))
    .sort((x, y) => (num(x.mv.n, Infinity) - num(y.mv.n, Infinity)) || (x.i - y.i))
    .map((x) => x.mv);
}

const inRange = (v) => Number.isInteger(v) && v >= 0 && v < DUEL_CARDS;

/**
 * @param {ReturnType<typeof replayDuel>} st @param {DuelMove} mv @param {number} now
 * @returns {{ok:boolean, reason?:'stale_index'|'not_your_turn'|'out_of_range'|'same_card'|'already_matched'|'too_early_pass'|'game_over'}}
 */
export function validateMove(st, mv, now) {
  if (!st || !mv || typeof mv !== 'object') return { ok: false, reason: 'stale_index' };
  if (st.done) return { ok: false, reason: 'game_over' };
  if (mv.n !== st.n) return { ok: false, reason: 'stale_index' };
  const roster = Array.isArray(st.roster) ? st.roster : null;
  if (typeof mv.by !== 'string' || (roster && !roster.includes(mv.by))) return { ok: false, reason: 'not_your_turn' };
  if (mv.pass === true) {
    if (mv.by === st.turn) return { ok: false, reason: 'not_your_turn' };
    if (num(Number(now), -Infinity) - num(st.turnSince) < DUEL_TURN_MS) return { ok: false, reason: 'too_early_pass' };
    return { ok: true };
  }
  if (mv.by !== st.turn) return { ok: false, reason: 'not_your_turn' };
  if (!inRange(mv.a) || !inRange(mv.b)) return { ok: false, reason: 'out_of_range' };
  if (mv.a === mv.b) return { ok: false, reason: 'same_card' };
  const matched = st.matched || {};
  if (matched[mv.a] !== undefined || matched[mv.b] !== undefined) return { ok: false, reason: 'already_matched' };
  return { ok: true };
}

/**
 * Áp một nước đã hợp lệ lên trạng thái (trả trạng thái mới, không sửa st).
 * @param {string[]} layout
 */
export function applyMove(st, layout, mv) {
  const next = {
    ...st,
    matched: { ...st.matched },
    pairs: { ...st.pairs },
    n: st.n + 1,
    last: mv,
    turnSince: num(mv.at, st.turnSince),
  };
  const other = st.roster.find((u) => u !== st.turn) ?? st.turn;
  if (mv.pass === true) {
    next.turn = mv.by; // 2 người: người bỏ qua lượt đối thủ nhận lượt
    next.lastHit = false;
    return next;
  }
  const hit = layout[mv.a] !== undefined && layout[mv.a] === layout[mv.b];
  next.lastHit = hit;
  if (hit) {
    next.matched[mv.a] = mv.by;
    next.matched[mv.b] = mv.by;
    next.pairs[mv.by] = (next.pairs[mv.by] || 0) + 1;
    next.lastHitAt = num(mv.at, 0);
    let total = 0;
    for (const v of Object.values(next.pairs)) total += v;
    next.done = total >= DUEL_PAIRS;
  } else {
    next.turn = other;
  }
  return next;
}

/**
 * Chơi lại toàn bộ nước đi. Nước không hợp lệ bị BỎ QUA (an toàn trước dữ liệu xấu).
 * @param {string[]} layout @param {DuelMove[]|object} moves @param {string[]} roster @param {number} seed @param {number} startAt
 * @returns {{ turn:string, n:number, matched:Record<number,string>, pairs:Record<string,number>, done:boolean,
 *             last:DuelMove|null, lastHit:boolean, turnSince:number, roster:string[] }}
 */
export function replayDuel(layout, moves, roster, seed, startAt) {
  const list = Array.isArray(roster) ? roster.filter((u) => typeof u === 'string') : [];
  const pairs = {};
  for (const u of list) pairs[u] = 0;
  let st = {
    turn: firstTurn(list, seed),
    n: 0,
    matched: {},
    pairs,
    done: false,
    last: null,
    lastHit: false,
    turnSince: num(Number(startAt)),
    roster: list,
  };
  const lay = Array.isArray(layout) ? layout : [];
  for (const mv of movesList(moves)) {
    if (st.done) break;
    if (!validateMove(st, mv, num(mv.at)).ok) continue;
    st = applyMove(st, lay, mv);
  }
  return st;
}

/**
 * Plugin cho khung trận T25. scoresOf → { uid: { s: số cặp, t: 0, d: done?1:0 } }.
 * Mục 8 Q4: bằng số cặp là hòa → t luôn 0 để rankScores không so thời gian (cả hai hạng 1).
 * @param {Array} cards
 */
export function createDuelPlugin(cards) {
  const cache = new Map();
  const layoutOf = (seed) => {
    const key = Number(seed) || 0;
    if (!cache.has(key)) {
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(key, buildDuelLayout(key, cards));
    }
    return cache.get(key);
  };
  const stateOf = (m) => replayDuel(layoutOf(m.seed), m.duel && m.duel.moves, duelRoster(m), m.seed, m.startAt);
  return {
    layoutOf,
    stateOf,
    scoresOf(m) {
      if (!m) return {};
      const st = stateOf(m);
      const out = {};
      for (const uid of st.roster) out[uid] = { s: st.pairs[uid] || 0, t: 0, d: st.done ? 1 : 0 };
      return out;
    },
    allDone(m) {
      if (!m) return false;
      return stateOf(m).done;
    },
  };
}
