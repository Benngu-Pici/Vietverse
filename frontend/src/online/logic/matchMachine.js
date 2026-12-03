// Khung minigame (docs/specs/T25.md mục 1 & 3). Logic thuần: không import firebase/react/three.
// Không có trọng tài máy chủ: mọi client tự suy phase theo đồng hồ máy chủ ước tính; chỉ chủ trận ghi bước chuyển.
import { electHost } from './hostElection.js';

export const MATCH_COUNTDOWN_MS = 5000;
export const MATCH_GRACE_MS = 2000; // sau endAt còn nhận điểm 2 s (độ trễ mạng); rules cùng giá trị
export const MATCH_HB_MS = 5000; // nhịp tim người chơi
export const MATCH_STALE_MS = 15000; // quá 15 s không nhịp tim = rời
export const LOBBY_MAX_MS = 5 * 60 * 1000; // sảnh mở quá 5 phút chưa bắt đầu = hết hạn
export const MATCH_RESULT_HOLD_MS = 30000; // giữ màn kết quả 30 s trước khi được mở trận mới cùng loại
export const MATCH_MIN_PLAYERS = 2;
export const MATCH_ID_RE = /^[A-Za-z0-9_-]{20}$/; // khóa push

/** @typedef {{ id:'quiz'|'race'|'duel', title:string, minPlayers:number, maxPlayers:number, durationMs:number, maxScore:number, enabled:boolean }} MatchType */
export const MATCH_TYPES = {
  quiz: { id: 'quiz', title: 'Đố Vui Thẻ Bài', minPlayers: 2, maxPlayers: 8, durationMs: 96000, maxScore: 8000, enabled: true }, // T34 bật
  race: { id: 'race', title: 'Đua Thuyền Hoa Đăng', minPlayers: 2, maxPlayers: 8, durationMs: 45000, maxScore: 10, enabled: true }, // T26 bật
  duel: { id: 'duel', title: 'Ghép Thẻ Đối Kháng', minPlayers: 2, maxPlayers: 2, durationMs: 300000, maxScore: 6, enabled: true }, // T35 bật: 6 cặp (3×4), xem online/logic/cardDuel.js
};

/** Thưởng mặc định (Câu hỏi Q1). Chỉ phát khi trận có kết quả và roster ≥ 2. */
export const MATCH_REWARDS = {
  1: { coins: 15, exp: 10 },
  2: { coins: 10, exp: 6 },
  3: { coins: 6, exp: 4 },
  other: { coins: 3, exp: 2 },
};
export const MATCH_REWARD_DAILY_CAP = 10; // số trận có thưởng mỗi UID mỗi ngày (chỉ client kiểm — Câu hỏi Q2)

const asMap = (v) => (v && typeof v === 'object' ? v : {});
const num = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Thông số loại trận (null nếu loại không tồn tại). */
export function matchTypeOf(m) {
  return (m && MATCH_TYPES[m.type]) || null;
}

/** Danh sách uid trong roster (thứ tự khóa). */
export function rosterOf(m) {
  return Object.keys(asMap(m && m.roster)).filter((uid) => m.roster[uid]);
}

/**
 * Người chơi còn sống: có trong players, không `left`, hb ≥ now - MATCH_STALE_MS. Sắp theo j tăng, hòa thì uid.
 * @param {object} m @param {number} now @returns {string[]}
 */
export function freshPlayers(m, now) {
  const players = asMap(m && m.players);
  const t = num(now);
  const alive = [];
  for (const [uid, p] of Object.entries(players)) {
    if (!p || typeof p !== 'object') continue;
    if (p.left !== undefined && p.left !== null) continue;
    if (t - num(p.hb, -Infinity) > MATCH_STALE_MS) continue;
    alive.push(uid);
  }
  alive.sort((a, b) => {
    const ja = num(players[a].j, Infinity);
    const jb = num(players[b].j, Infinity);
    if (ja !== jb) return ja < jb ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  });
  return alive;
}

/** Chủ trận đúng: m.host nếu còn sống, ngược lại electHost (T22) trên freshPlayers (map hb → at). null nếu không còn ai. */
export function matchHost(m, now) {
  const alive = freshPlayers(m, now);
  if (!alive.length) return null;
  if (m.host && alive.includes(m.host)) return m.host;
  const players = asMap(m.players);
  const pool = {};
  for (const uid of alive) pool[uid] = { j: players[uid].j, at: players[uid].hb };
  return electHost(pool, { now, staleMs: MATCH_STALE_MS });
}

/**
 * Phase hiển thị.
 * @returns {'lobby'|'countdown'|'playing'|'finishing'|'result'|'cancelled'|'stale'}
 */
export function derivePhase(m, now) {
  if (!m || typeof m !== 'object') return 'stale';
  const t = num(now);
  if (m.phase === 'lobby') {
    if (t - num(m.createdAt) > LOBBY_MAX_MS) return 'stale';
    if (!freshPlayers(m, t).length) return 'stale';
    return 'lobby';
  }
  if (m.phase === 'countdown') {
    const startAt = num(m.startAt);
    const endAt = num(m.endAt);
    const alive = freshPlayers(m, t);
    const roster = asMap(m.roster);
    const rosterAlive = alive.filter((uid) => roster[uid]);
    if (!rosterAlive.length && t > endAt + MATCH_GRACE_MS + MATCH_STALE_MS) return 'stale';
    if (t < startAt) return 'countdown';
    if (t < endAt) return 'playing';
    return 'finishing';
  }
  if (m.phase === 'result' || m.phase === 'cancelled') return m.phase;
  return 'stale';
}

/** Ghế của uid trong sảnh (theo seats), null nếu không có. */
function seatOf(m, uid) {
  const seats = asMap(m && m.seats);
  for (const [k, v] of Object.entries(seats)) if (v === uid) return Number(k);
  const p = asMap(m && m.players)[uid];
  return p && Number.isInteger(p.seat) ? p.seat : null;
}

/**
 * @returns {{ok:boolean, reason?:'not_lobby'|'full'|'already_in'|'stale', seat?:number}}
 * seat = ghế trống nhỏ nhất < maxPlayers (ghế của người treo coi như trống). Khi 'already_in' kèm ghế đang giữ.
 */
export function canJoin(m, now, uid) {
  const phase = derivePhase(m, now);
  if (phase === 'stale') return { ok: false, reason: 'stale' };
  if (phase !== 'lobby') return { ok: false, reason: 'not_lobby' };
  const players = asMap(m.players);
  if (uid && players[uid] && (players[uid].left === undefined || players[uid].left === null)) {
    const seat = seatOf(m, uid);
    return seat === null ? { ok: false, reason: 'already_in' } : { ok: false, reason: 'already_in', seat };
  }
  const type = matchTypeOf(m);
  const max = type ? type.maxPlayers : 8;
  const alive = new Set(freshPlayers(m, now));
  const seats = asMap(m.seats);
  for (let s = 0; s < max; s += 1) {
    const occ = seats[s];
    if (!occ || !alive.has(occ)) return { ok: true, seat: s };
  }
  return { ok: false, reason: 'full' };
}

/**
 * Điều kiện chủ trận bắt đầu.
 * @returns {{ok:boolean, reason?:'not_host'|'not_lobby'|'not_enough_ready', roster?:string[]}}
 */
export function canStart(m, now, uid) {
  if (!m || matchHost(m, now) !== uid) return { ok: false, reason: 'not_host' };
  if (derivePhase(m, now) !== 'lobby') return { ok: false, reason: 'not_lobby' };
  const players = asMap(m.players);
  const roster = freshPlayers(m, now).filter((u) => players[u].ready === true);
  const type = matchTypeOf(m);
  const min = type ? type.minPlayers : MATCH_MIN_PLAYERS;
  if (roster.length < min) return { ok: false, reason: 'not_enough_ready' };
  return { ok: true, roster };
}

/**
 * Xếp hạng: s giảm dần → t tăng dần → uid tăng dần. Hạng kiểu thi đấu: cùng s và t → cùng hạng (1,1,3).
 * @param {Record<string,{s:number, t:number}>} scores @param {string[]} roster @param {number} durationMs
 * @returns {{uid:string, r:number, s:number, t:number}[]}
 */
export function rankScores(scores, roster, durationMs) {
  const map = asMap(scores);
  const list = [];
  const seen = new Set();
  for (const uid of Array.isArray(roster) ? roster : []) {
    if (typeof uid !== 'string' || seen.has(uid)) continue;
    seen.add(uid);
    const sc = map[uid];
    const has = sc && typeof sc === 'object';
    list.push({ uid, s: has ? num(sc.s) : 0, t: has ? num(sc.t, num(durationMs)) : num(durationMs) });
  }
  list.sort((a, b) => (b.s - a.s) || (a.t - b.t) || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0));
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const prev = out[i - 1];
    const r = prev && prev.s === list[i].s && prev.t === list[i].t ? prev.r : i + 1;
    out.push({ uid: list[i].uid, r, s: list[i].s, t: list[i].t });
  }
  return out;
}

/**
 * @typedef {Object} MatchPlugin
 * @property {(m:object, now:number) => Record<string,{s:number, t:number, d:0|1}>} scoresOf
 * @property {(m:object, now:number) => boolean} [allDone]
 */
/** Plugin mặc định: đọc m.scores. */
export const DEFAULT_PLUGIN = Object.freeze({
  scoresOf: (m) => (m && m.scores && typeof m.scores === 'object' ? m.scores : {}),
});

/**
 * Việc chủ trận phải làm tại thời điểm now. Trả tối đa 1 hành động (null nếu không phải chủ trận hoặc không có việc).
 * Thứ tự: takeover → lobby_expired → autostart → cancel not_enough_players → finalize.
 */
export function hostDuties(m, now, me, plugin) {
  if (!m || typeof m !== 'object' || !me) return null;
  if (matchHost(m, now) !== me) return null;
  if (m.host !== me) return { type: 'takeover' };
  const type = matchTypeOf(m);
  if (!type) return null;
  const p = plugin && typeof plugin.scoresOf === 'function' ? plugin : DEFAULT_PLUGIN;
  const t = num(now);
  const alive = freshPlayers(m, t);

  if (m.phase === 'lobby') {
    if (t - num(m.createdAt) > LOBBY_MAX_MS) return { type: 'cancel', reason: 'lobby_expired' };
    const players = asMap(m.players);
    if (alive.length >= type.maxPlayers && alive.every((u) => players[u].ready === true)) {
      return { type: 'autostart', roster: alive.slice(0, type.maxPlayers) };
    }
    return null;
  }

  if (m.phase === 'countdown') {
    const roster = rosterOf(m);
    const rosterSet = new Set(roster);
    const rosterAlive = alive.filter((u) => rosterSet.has(u));
    const startAt = num(m.startAt);
    const endAt = num(m.endAt);
    if (t < startAt) {
      if (rosterAlive.length < type.minPlayers) return { type: 'cancel', reason: 'not_enough_players' };
      return null;
    }
    let done = t >= endAt + MATCH_GRACE_MS || rosterAlive.length <= 1;
    if (!done) {
      if (typeof p.allDone === 'function') {
        done = Boolean(p.allDone(m, t));
      } else {
        const sc = asMap(p.scoresOf(m, t));
        done = rosterAlive.length > 0 && rosterAlive.every((u) => sc[u] && Number(sc[u].d) === 1);
      }
    }
    if (!done) return null;
    return { type: 'finalize', rank: rankScores(p.scoresOf(m, t), roster, type.durationMs) };
  }
  return null;
}

/** @returns {{coins:number, exp:number}|null}  null nếu rosterSize < MATCH_MIN_PLAYERS */
export function rewardForRank(rank, rosterSize) {
  if (!(Number(rosterSize) >= MATCH_MIN_PLAYERS)) return null;
  const r = Math.floor(Number(rank));
  if (!(r >= 1)) return null;
  const reward = MATCH_REWARDS[r] || MATCH_REWARDS.other;
  return { coins: reward.coins, exp: reward.exp };
}

/**
 * Mục bảng xếp hạng mới. null nếu prev?.last === matchId (đã tính).
 * @param {object|null} prev @param {{matchId:string, r:number, s:number, name:string, now:number}} res
 */
export function nextLeaderEntry(prev, res) {
  if (!res || !res.matchId) return null;
  const old = prev && typeof prev === 'object' ? prev : null;
  if (old && old.last === res.matchId) return null;
  const s = num(res.s);
  return {
    n: String(res.name ?? '').trim().slice(0, 24) || 'Nhà Khám Phá',
    best: old ? Math.max(num(old.best), s) : s,
    wins: (old ? num(old.wins) : 0) + (Number(res.r) === 1 ? 1 : 0),
    plays: (old ? num(old.plays) : 0) + 1,
    last: res.matchId,
    at: num(res.now),
  };
}
