// Dịch vụ khung minigame (docs/specs/T25.md mục 4, T34 mục 3). Chỉ dùng OnlineStore.
// Không có trọng tài máy chủ: chủ trận (người sống có j nhỏ nhất) ghi các bước chuyển; rules chặn ghi sai.
// KHÔNG import bộ bài ở đây: plugin quiz được truyền từ UI (useMatch) qua tham số.
import { ONLINE_ROOT, paths } from '../config.js';
import { dayKey } from '../logic/coop.js';
import {
  DEFAULT_PLUGIN,
  LOBBY_MAX_MS,
  MATCH_COUNTDOWN_MS,
  MATCH_GRACE_MS,
  MATCH_ID_RE,
  MATCH_RESULT_HOLD_MS,
  MATCH_REWARD_DAILY_CAP,
  MATCH_STALE_MS,
  MATCH_TYPES,
  canJoin,
  canStart,
  derivePhase,
  freshPlayers,
  hostDuties,
  nextLeaderEntry,
  rewardForRank,
} from '../logic/matchMachine.js';
import { QUIZ_ANSWER_MS, QUIZ_LATENCY_GRACE_MS, QUIZ_QUESTIONS, QUIZ_SLOT_MS } from '../logic/quiz.js';
import { applyMove, validateMove } from '../logic/cardDuel.js';

const ROOM_RE = /^kp-([1-9]|1[0-9]|20)$/;
const TYPE_IDS = Object.keys(MATCH_TYPES);
const asMap = (v) => (v && typeof v === 'object' ? v : {});
const cleanName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Nhà Khám Phá';
const fail = (code) => new Error(code);

/**
 * @param {OnlineStore} store
 * @param {OnlineConfig & { matchTypesEnabled?: string[] }} [config]
 * @param {{ plugins?: Record<string, MatchPlugin>, rand?: () => number, types?: string[] }} [deps]
 * @returns {MatchService} typedef ở docs/specs/T25.md mục 4
 */
export function createMatchService(store, config = {}, deps = {}) {
  const rand = typeof deps.rand === 'function' ? deps.rand : Math.random;
  const plugins = asMap(deps.plugins);
  const extraTypes = new Set([
    ...(Array.isArray(config?.matchTypesEnabled) ? config.matchTypesEnabled : []),
    ...(Array.isArray(deps.types) ? deps.types : []),
  ]);
  const joined = new Set(); // matchId mình đang có ghế (để heartbeat không tạo bản ghi rỗng)
  const armed = new Set(); // matchId đã đổi onDisconnect sang "left" (trận đã bắt đầu)

  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw fail('not_signed_in');
    return uid;
  };
  const typeEnabled = (type) => Boolean(MATCH_TYPES[type] && (MATCH_TYPES[type].enabled || extraTypes.has(type)));
  const checkMatchId = (matchId) => {
    if (!MATCH_ID_RE.test(String(matchId ?? ''))) throw fail('invalid_match');
  };
  const readMatch = (matchId) => store.get(paths.match(matchId));

  /** Trận đã bắt đầu & mình trong roster: rời mạng không xóa ghế/điểm, chỉ đánh dấu left. */
  const armLeftOnDisconnect = async (matchId, m, uid) => {
    if (armed.has(matchId) || !m || m.phase !== 'countdown' || !asMap(m.roster)[uid]) return;
    armed.add(matchId);
    const seat = asMap(m.players)[uid]?.seat;
    try {
      if (Number.isInteger(seat)) await store.cancelOnDisconnect(paths.match(matchId, `seats/${seat}`));
      await store.cancelOnDisconnect(paths.match(matchId, `players/${uid}`));
      await store.onDisconnectSet(paths.match(matchId, `players/${uid}/left`), store.serverTimestamp());
    } catch {
      armed.delete(matchId);
    }
  };

  /** Có được ghi đè con trỏ sảnh cũ không (khớp rules lobbies/$room/$type). */
  const pointerReplaceable = (old, now) => {
    if (!old) return true;
    if ((old.phase === 'result' || old.phase === 'cancelled') && now - Number(old.phaseAt || 0) > MATCH_RESULT_HOLD_MS) return true;
    const host = asMap(old.players)[old.host];
    if (!host || now - Number(host.hb || 0) > MATCH_STALE_MS) return true;
    return old.phase === 'lobby' && now - Number(old.createdAt || 0) > LOBBY_MAX_MS;
  };
  /** Có được xóa hẳn trận cũ không (khớp rules matches/$match khi xóa). */
  const matchDeletable = (old, now) => {
    if (!old) return false;
    if ((old.phase === 'result' || old.phase === 'cancelled') && now - Number(old.phaseAt || 0) > MATCH_RESULT_HOLD_MS) return true;
    const host = asMap(old.players)[old.host];
    return (!host || now - Number(host.hb || 0) > MATCH_STALE_MS) && freshPlayers(old, now).length === 0;
  };

  /** Tìm matchId của bản ghi trận (bản ghi RTDB không chứa id). */
  const resolveMatchId = async (m) => {
    if (m && typeof m.id === 'string' && MATCH_ID_RE.test(m.id)) return m.id;
    if (m && typeof m.matchId === 'string' && MATCH_ID_RE.test(m.matchId)) return m.matchId;
    if (!m || !ROOM_RE.test(String(m.room ?? '')) || !MATCH_TYPES[m.type]) return null;
    const ptr = await store.get(paths.lobby(m.room, m.type));
    if (typeof ptr !== 'string' || !MATCH_ID_RE.test(ptr)) return null;
    const createdAt = await store.get(paths.match(ptr, 'createdAt'));
    return createdAt === m.createdAt ? ptr : null;
  };

  const service = {
    watchLobbies(roomId, cb) {
      if (!ROOM_RE.test(String(roomId ?? ''))) {
        queueMicrotask(() => cb({ quiz: null, race: null, duel: null }));
        return () => {};
      }
      let active = true;
      const state = {}; // type → { matchId, match, off }
      const emit = () => {
        if (!active) return;
        const out = {};
        for (const type of TYPE_IDS) {
          const s = state[type];
          out[type] = s ? { matchId: s.matchId, match: s.match } : null;
        }
        cb(out);
      };
      const offRoot = store.subscribe(paths.lobby(roomId), (v) => {
        if (!active) return;
        const ptrs = asMap(v);
        let changed = false;
        for (const type of TYPE_IDS) {
          const id = typeof ptrs[type] === 'string' && MATCH_ID_RE.test(ptrs[type]) ? ptrs[type] : null;
          const cur = state[type];
          if (cur && cur.matchId === id) continue;
          if (cur) {
            cur.off();
            delete state[type];
            changed = true;
          }
          if (id) {
            const entry = { matchId: id, match: null, off: () => {} };
            state[type] = entry;
            entry.off = store.subscribe(paths.match(id), (m) => {
              if (!active || state[type] !== entry) return;
              entry.match = m && typeof m === 'object' ? m : null;
              emit();
            });
            changed = true;
          }
        }
        if (changed) emit();
      });
      return () => {
        active = false;
        offRoot();
        for (const type of TYPE_IDS) state[type]?.off();
      };
    },

    watchMatch(matchId, cb) {
      if (!MATCH_ID_RE.test(String(matchId ?? ''))) {
        queueMicrotask(() => cb(null));
        return () => {};
      }
      let active = true;
      const off = store.subscribe(paths.match(matchId), (v) => {
        if (!active) return;
        const m = v && typeof v === 'object' ? v : null;
        const uid = store.uid();
        if (uid && m) armLeftOnDisconnect(matchId, m, uid);
        cb(m);
      });
      return () => {
        active = false;
        off();
      };
    },

    async open(roomId, type, me) {
      if (!typeEnabled(type)) throw fail('type_disabled');
      if (!ROOM_RE.test(String(roomId ?? ''))) throw fail('invalid_room');
      const uid = requireUid();
      const lobbyPath = paths.lobby(roomId, type);
      const oldId = await store.get(lobbyPath);
      const oldPtr = typeof oldId === 'string' && MATCH_ID_RE.test(oldId) ? oldId : null;
      const old = oldPtr ? await readMatch(oldPtr) : null;
      const now = store.now();
      if (oldPtr && old) {
        // Sảnh đang mở (kể cả khi mình đã ở trong → join trả ghế cũ).
        if (derivePhase(old, now) === 'lobby') {
          const { seat } = await service.join(oldPtr, me);
          return { matchId: oldPtr, seat };
        }
        if (!pointerReplaceable(old, now)) throw fail('busy');
      }

      const matchId = store.newKey(`${ONLINE_ROOT}/matches`);
      const ts = store.serverTimestamp();
      const match = {
        type,
        room: roomId,
        host: uid,
        createdAt: ts,
        phase: 'lobby',
        phaseAt: ts,
        seed: Math.floor(rand() * 2 ** 31) % 2 ** 31,
        seats: { 0: uid },
        players: { [uid]: { n: cleanName(me?.name), seat: 0, j: ts, ready: false, hb: ts } },
      };
      await store.set(paths.match(matchId), match);
      // Hai người mở cùng lúc: chỉ một người đổi được con trỏ; người thua xóa trận của mình rồi vào trận kia.
      const tx = await store.transaction(lobbyPath, (cur) => ((cur ?? null) === (oldId ?? null) ? matchId : undefined));
      if (!tx || !tx.committed) {
        await store.remove(paths.match(matchId)).catch(() => {});
        const winner = tx?.value;
        if (typeof winner !== 'string' || !MATCH_ID_RE.test(winner)) throw fail('busy');
        const { seat } = await service.join(winner, me);
        return { matchId: winner, seat };
      }
      joined.add(matchId);
      await store.onDisconnectSet(paths.match(matchId, 'seats/0'), null);
      await store.onDisconnectSet(paths.match(matchId, `players/${uid}`), null);
      if (oldPtr && matchDeletable(old, now)) await store.remove(paths.match(oldPtr)).catch(() => {});
      return { matchId, seat: 0 };
    },

    async join(matchId, me) {
      checkMatchId(matchId);
      const uid = requireUid();
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const m = await readMatch(matchId);
        if (!m) throw fail('stale');
        const now = store.now();
        const c = canJoin(m, now, uid);
        if (c.reason === 'already_in' && Number.isInteger(c.seat)) {
          joined.add(matchId);
          await store.set(paths.match(matchId, `players/${uid}/hb`), store.serverTimestamp());
          return { seat: c.seat };
        }
        if (!c.ok) throw fail(c.reason);
        const seat = c.seat;
        const prevHolder = asMap(m.seats)[seat] || null;
        const tx = await store.transaction(paths.match(matchId, `seats/${seat}`), (cur) => (
          !cur || cur === uid || cur === prevHolder ? uid : undefined
        ));
        if (!tx || !tx.committed) continue; // có người khác vừa chiếm ghế → thử ghế kế
        if (prevHolder && prevHolder !== uid) {
          await store.remove(paths.match(matchId, `players/${prevHolder}`)).catch(() => {});
        }
        await store.onDisconnectSet(paths.match(matchId, `seats/${seat}`), null);
        await store.onDisconnectSet(paths.match(matchId, `players/${uid}`), null);
        const ts = store.serverTimestamp();
        await store.set(paths.match(matchId, `players/${uid}`), { n: cleanName(me?.name), seat, j: ts, ready: false, hb: ts });
        joined.add(matchId);
        return { seat };
      }
      throw fail('full');
    },

    async leave(matchId) {
      checkMatchId(matchId);
      const uid = requireUid();
      const m = await readMatch(matchId);
      joined.delete(matchId);
      if (!m || !asMap(m.players)[uid]) return;
      const me = m.players[uid];
      if (m.phase === 'lobby') {
        const updates = { [paths.match(matchId, `players/${uid}`)]: null };
        const seats = asMap(m.seats);
        for (const [k, v] of Object.entries(seats)) if (v === uid) updates[paths.match(matchId, `seats/${k}`)] = null;
        if (m.host === uid) {
          const next = freshPlayers(m, store.now()).find((u) => u !== uid);
          if (next) updates[paths.match(matchId, 'host')] = next;
        }
        await store.update(updates);
        if (Number.isInteger(me.seat)) await store.cancelOnDisconnect(paths.match(matchId, `seats/${me.seat}`));
        await store.cancelOnDisconnect(paths.match(matchId, `players/${uid}`));
        return;
      }
      if (m.phase === 'countdown' && (me.left === undefined || me.left === null)) {
        await store.set(paths.match(matchId, `players/${uid}/left`), store.serverTimestamp());
      }
      // onDisconnect(ref).cancel() chỉ hủy đúng node đó: hủy cả ghế (nếu chưa kịp armLeftOnDisconnect) và nhánh left.
      if (Number.isInteger(me.seat)) await store.cancelOnDisconnect(paths.match(matchId, `seats/${me.seat}`));
      await store.cancelOnDisconnect(paths.match(matchId, `players/${uid}`));
      await store.cancelOnDisconnect(paths.match(matchId, `players/${uid}/left`));
      armed.delete(matchId);
    },

    async setReady(matchId, ready) {
      checkMatchId(matchId);
      const uid = requireUid();
      const m = await readMatch(matchId);
      if (!m || !asMap(m.players)[uid]) throw fail('not_in_match');
      if (m.phase !== 'lobby') throw fail('not_lobby');
      await store.update({
        [paths.match(matchId, `players/${uid}/ready`)]: Boolean(ready),
        [paths.match(matchId, `players/${uid}/hb`)]: store.serverTimestamp(),
      });
    },

    async heartbeat(matchId) {
      checkMatchId(matchId);
      const uid = requireUid();
      if (!joined.has(matchId)) {
        const seat = await store.get(paths.match(matchId, `players/${uid}/seat`));
        if (seat === null || seat === undefined) return;
        joined.add(matchId);
      }
      await store.set(paths.match(matchId, `players/${uid}/hb`), store.serverTimestamp());
    },

    async start(matchId) {
      checkMatchId(matchId);
      const uid = requireUid();
      const m = await readMatch(matchId);
      const now = store.now();
      const c = canStart(m, now, uid);
      if (!c.ok) throw fail(c.reason);
      await writeCountdown(matchId, m, now, c.roster);
      await armLeftOnDisconnect(matchId, { ...m, phase: 'countdown', roster: Object.fromEntries(c.roster.map((u) => [u, true])) }, uid);
    },

    async submitScore(matchId, s) {
      checkMatchId(matchId);
      const uid = requireUid();
      const m = await readMatch(matchId);
      if (!m || !asMap(m.roster)[uid]) throw fail('not_in_roster');
      const now = store.now();
      if (m.phase !== 'countdown' || now < Number(m.startAt) - 1000 || now > Number(m.endAt) + MATCH_GRACE_MS) {
        throw fail('too_late');
      }
      const type = MATCH_TYPES[m.type];
      const score = Math.max(0, Math.min(type.maxScore, Math.floor(Number(s?.score) || 0)));
      const time = Math.max(0, Math.min(type.durationMs, Math.round(Number(s?.time) || 0)));
      const d = s?.done ? 1 : 0;
      await store.transaction(paths.match(matchId, `scores/${uid}`), (cur) => {
        if (cur && typeof cur === 'object') {
          const prevS = Number(cur.s) || 0;
          if (score < prevS) return undefined; // điểm chỉ tăng — bỏ qua, không lỗi
          if (score === prevS && Number(cur.d) === d) return undefined;
        }
        return { s: score, t: time, d, at: store.serverTimestamp() };
      });
    },

    /** T34 · ghi đáp án một lần cho câu q (giờ máy chủ). */
    async submitAnswer(matchId, q, c) {
      checkMatchId(matchId);
      const uid = requireUid();
      const qi = Number(q);
      const ci = Number(c);
      if (!Number.isInteger(qi) || qi < 0 || qi >= QUIZ_QUESTIONS || !Number.isInteger(ci) || ci < 0 || ci > 3) {
        throw fail('invalid_answer');
      }
      const m = await readMatch(matchId);
      if (!m || !asMap(m.roster)[uid]) throw fail('not_in_roster');
      if (m.type !== 'quiz') throw fail('wrong_type');
      const now = store.now();
      const qStart = Number(m.startAt) + qi * QUIZ_SLOT_MS;
      if (m.phase !== 'countdown') throw fail('too_late');
      if (now < qStart - 500) throw fail('too_early');
      if (now > qStart + QUIZ_ANSWER_MS + QUIZ_LATENCY_GRACE_MS) throw fail('too_late');
      const path = paths.match(matchId, `answers/${uid}/${qi}`);
      if (await store.get(path)) throw fail('already_answered');
      const tx = await store.transaction(path, (cur) => (cur ? undefined : { q: qi, c: ci, at: store.serverTimestamp() }));
      if (!tx || !tx.committed) throw fail('already_answered');
    },

    /**
     * T35 · ghi một nước Ghép Thẻ Đối Kháng (giờ máy chủ). pick = {a, b} | {pass:true}.
     * plugin (createDuelPlugin) truyền từ UI; nếu thiếu dùng deps.plugins.duel. Không import bộ bài ở đây.
     * Chiếm khóa duel/moves/{n} bằng transaction (hai client cùng ghi một n → bên thua nhận 'stale_index'),
     * rồi ghi duel/turn = { uid: lượt kế theo replay, n: n + 1, at }.
     */
    async submitDuelMove(matchId, pick, plugin) {
      checkMatchId(matchId);
      const uid = requireUid();
      const p = plugin || plugins.duel;
      if (!p || typeof p.stateOf !== 'function' || typeof p.layoutOf !== 'function') throw fail('no_plugin');
      const m = await readMatch(matchId);
      if (!m || !asMap(m.roster)[uid]) throw fail('not_in_roster');
      if (m.type !== 'duel') throw fail('wrong_type');
      const now = store.now();
      if (m.phase !== 'countdown' || now > Number(m.endAt) + MATCH_GRACE_MS) throw fail('too_late');
      if (now < Number(m.startAt)) throw fail('too_early');
      const st = p.stateOf(m);
      const duel = asMap(m.duel);
      const turn = asMap(duel.turn);
      // Tự sửa con trỏ lượt nếu nước trước đã ghi nhưng duel/turn chưa kịp cập nhật (client trước rớt mạng).
      if (st.n > 0 && Number(turn.n ?? 0) < st.n && !st.done) {
        await store.update({ [paths.match(matchId, 'duel/turn')]: { uid: st.turn, n: st.n, at: store.serverTimestamp() } }).catch(() => {});
      }
      const n = st.n;
      const mv = pick && pick.pass === true
        ? { n, by: uid, pass: true, at: now }
        : { n, by: uid, a: Number(pick?.a), b: Number(pick?.b), at: now };
      const v = validateMove(st, mv, now);
      if (!v.ok) throw fail(v.reason);
      const next = applyMove(st, p.layoutOf(m.seed), mv);
      const record = { ...mv, at: store.serverTimestamp() };
      const movePath = paths.match(matchId, `duel/moves/${n}`);
      let tx;
      try {
        tx = await store.transaction(movePath, (cur) => (cur ? undefined : record));
      } catch (err) {
        // RTDB thật: rules từ chối (n lệch duel/turn.n hoặc moves/n đã có) → coi như thua đua.
        if (await store.get(movePath).catch(() => null)) throw fail('stale_index');
        throw err;
      }
      if (!tx || !tx.committed) throw fail('stale_index');
      await store.update({
        [paths.match(matchId, 'duel/turn')]: { uid: next.turn, n: n + 1, at: store.serverTimestamp() },
      });
    },

    async runHostDuties(m, me, plugin) {
      const uid = me || store.uid();
      if (!m || !uid) return null;
      const p = plugin || plugins[m.type] || DEFAULT_PLUGIN;
      const now = store.now();
      const act = hostDuties(m, now, uid, p);
      if (!act) return null;
      const matchId = await resolveMatchId(m);
      if (!matchId) return null;
      const at = (sub) => paths.match(matchId, sub);
      const ts = store.serverTimestamp();
      if (act.type === 'takeover') {
        await store.update({ [at('host')]: uid });
      } else if (act.type === 'cancel') {
        await store.update({ [at('phase')]: 'cancelled', [at('phaseAt')]: ts, [at('cancelReason')]: act.reason });
      } else if (act.type === 'autostart') {
        await writeCountdown(matchId, m, now, act.roster);
      } else if (act.type === 'finalize') {
        const rank = {};
        for (const row of act.rank) rank[row.uid] = { r: row.r, s: row.s, t: row.t };
        await store.update({
          [at('result')]: { at: ts, by: uid, rank },
          [at('phase')]: 'result',
          [at('phaseAt')]: ts,
        });
      }
      return act.type;
    },

    async claimReward(matchId) {
      checkMatchId(matchId);
      const uid = requireUid();
      const m = await readMatch(matchId);
      const mine = m?.result?.rank?.[uid];
      if (!mine) return null;
      const rosterSize = Object.keys(asMap(m.roster)).length || Object.keys(asMap(m.result.rank)).length;
      const reward = rewardForRank(mine.r, rosterSize);
      if (!reward) return null;
      const claimId = `match~${matchId}`;
      const claimPath = paths.rewardClaims(uid, claimId);
      if (await store.get(claimPath)) return null;
      const now = store.now();
      const day = dayKey(now);
      const claims = asMap(await store.get(paths.rewardClaims(uid)));
      let today = 0;
      for (const c of Object.values(claims)) if (c && c.kind === 'match' && c.day === day) today += 1;
      if (today >= MATCH_REWARD_DAILY_CAP) return null;
      const record = { kind: 'match', match: matchId, type: m.type, rank: mine.r, day, at: store.serverTimestamp() };
      const tx = await store.transaction(claimPath, (cur) => (cur ? undefined : record));
      if (!tx || !tx.committed) return null;
      return { claimId, reward };
    },

    async updateLeaderboard(matchId, name) {
      checkMatchId(matchId);
      const uid = requireUid();
      const m = await readMatch(matchId);
      const mine = m?.result?.rank?.[uid];
      if (!mine || !MATCH_TYPES[m.type]) return false;
      const now = store.now();
      const tx = await store.transaction(paths.leaderboard(m.type, uid), (cur) => {
        const entry = nextLeaderEntry(cur, { matchId, r: mine.r, s: mine.s, name: cleanName(name), now });
        return entry ? { ...entry, at: store.serverTimestamp() } : undefined;
      });
      return Boolean(tx && tx.committed);
    },

    async topLeaderboard(type, limit = 10) {
      if (!MATCH_TYPES[type]) return [];
      const n = Math.max(1, Math.min(50, Math.floor(Number(limit) || 10)));
      const v = asMap(await store.get(paths.leaderboard(type), { orderBy: 'best', limitToLast: n }));
      return Object.entries(v)
        .filter(([, e]) => e && typeof e === 'object')
        .map(([uid, e]) => ({ uid, ...e }))
        .sort((a, b) => (Number(b.best) || 0) - (Number(a.best) || 0) || (a.uid < b.uid ? -1 : 1));
    },
  };

  /** Chủ trận ghi lobby → countdown (phase + phaseAt + startAt + endAt + roster trong một update). */
  async function writeCountdown(matchId, m, now, roster) {
    const type = MATCH_TYPES[m.type];
    const startAt = now + MATCH_COUNTDOWN_MS;
    const rosterMap = {};
    for (const u of roster) rosterMap[u] = true;
    await store.update({
      [paths.match(matchId, 'phase')]: 'countdown',
      [paths.match(matchId, 'phaseAt')]: store.serverTimestamp(),
      [paths.match(matchId, 'startAt')]: startAt,
      [paths.match(matchId, 'endAt')]: startAt + type.durationMs,
      [paths.match(matchId, 'roster')]: rosterMap,
    });
  }

  return service;
}
