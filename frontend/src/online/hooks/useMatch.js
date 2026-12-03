// Khung minigame phía React (docs/specs/T25.md mục 5). Hook nhỏ: chỉ import logic thuần, không import firebase/bộ bài.
// - Đồng hồ: setInterval 250 ms đọc store.now(); chỉ setState khi phase hoặc số giây còn lại đổi (GameRoute không render 4 lần/s).
// - Trong trận: nhịp tim mỗi MATCH_HB_MS; mỗi 500 ms nếu mình là chủ trận → runHostDuties (cờ chống chạy chồng).
// - Thấy result có mình: claimReward → grantOnlineReward (T24) → updateLeaderboard, mỗi việc đúng một lần mỗi matchId.
// - roomId đổi / unmount: rời trận đang ở (nếu chưa có kết quả), hủy mọi subscribe/interval.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MATCH_HB_MS, MATCH_TYPES, derivePhase, matchHost } from '../logic/matchMachine.js';

const CLOCK_MS = 250;
const HOST_MS = 500;
const EMPTY_LOBBIES = Object.freeze({ quiz: null, race: null, duel: null });
// Loại cần plugin riêng để chấm (không dùng nhánh scores): chưa nạp plugin thì không chốt kết quả.
const PLUGIN_REQUIRED = new Set(['quiz', 'duel']);

const isLeft = (p) => p && p.left !== undefined && p.left !== null;

/**
 * @param {object|null} online
 * @param {{ roomId:string|null, me:{uid:string, name:string}, plugins?:Record<string,object>,
 *           grantOnlineReward?:(claimId:string, reward:{coins:number, exp:number})=>Promise<string>|string }} opt
 */
export function useMatch(online, opt = {}) {
  const roomId = opt.roomId || null;
  const uid = opt.me?.uid || null;
  const name = opt.me?.name || '';
  const svc = online?.matches || null;
  const store = online?.store || null;

  const [lobbies, setLobbies] = useState(EMPTY_LOBBIES);
  const [matchId, setMatchId] = useState(null);
  const [match, setMatch] = useState(null);
  const [clock, setClock] = useState({ phase: 'stale', sec: 0, now: 0 });
  const [error, setError] = useState(null);
  const [reward, setReward] = useState(null); // { matchId, state:'pending'|'granted'|'none', reward }
  const [leaderboard, setLeaderboard] = useState({});

  const latest = useRef({});
  latest.current = { svc, store, uid, name, roomId, matchId, match, plugins: opt.plugins || null, grant: opt.grantOnlineReward || null };
  // Trận người chơi đã chủ động rời/đóng: không tự nhận lại (RTDB có thể chưa kịp xóa players/{uid}).
  // Gỡ khỏi tập khi người chơi chủ động open/join lại đúng trận đó.
  const dismissedRef = useRef(null);
  if (!dismissedRef.current) dismissedRef.current = new Set();

  // Lỗi tự ẩn sau 4 s.
  useEffect(() => {
    if (!error) return undefined;
    const t = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(t);
  }, [error]);

  // Sảnh của phòng hiện tại.
  useEffect(() => {
    setLobbies(EMPTY_LOBBIES);
    if (!svc || !roomId || !uid) return undefined;
    let active = true;
    const off = svc.watchLobbies(roomId, (l) => {
      if (active && store.uid() === uid) setLobbies(l || EMPTY_LOBBIES);
    });
    return () => {
      active = false;
      off();
    };
  }, [svc, store, roomId, uid]);

  // Tự nhận lại trận mình đang có ghế (vd. sau khi mở/vào từ thiết bị khác trong cùng phiên).
  useEffect(() => {
    if (matchId || !uid) return;
    const now = store ? store.now() : Date.now();
    for (const type of Object.keys(lobbies)) {
      const l = lobbies[type];
      if (!l || dismissedRef.current.has(l.matchId)) continue;
      const p = l.match?.players?.[uid];
      if (p && !isLeft(p) && l.match.phase !== 'result' && l.match.phase !== 'cancelled'
        && derivePhase(l.match, now) !== 'stale') {
        setMatchId(l.matchId);
        return;
      }
    }
  }, [lobbies, matchId, uid, store]);

  // Theo dõi trận đang ở.
  useEffect(() => {
    setMatch(null);
    if (!svc || !matchId) return undefined;
    let active = true;
    let seen = false;
    const off = svc.watchMatch(matchId, (m) => {
      if (!active || store.uid() !== uid) return;
      if (!m) {
        // Trận bị dọn (hết hạn) → thoát về sảnh.
        if (seen) setMatchId(null);
        return;
      }
      seen = true;
      setMatch(m);
    });
    return () => {
      active = false;
      off();
    };
  }, [svc, store, matchId, uid]);

  // Rời trận khi đổi phòng / unmount (nếu chưa có kết quả).
  useEffect(() => () => {
    const { svc: s, matchId: id, match: m } = latest.current;
    if (s && id && (!m || (m.phase !== 'result' && m.phase !== 'cancelled'))) s.leave(id).catch(() => {});
  }, [svc, roomId]);
  useEffect(() => {
    setMatchId(null);
    setReward(null);
  }, [svc, roomId, uid]);

  // Đồng hồ 250 ms: chỉ đẩy ra React khi phase hoặc số giây đổi.
  useEffect(() => {
    if (!store || !matchId || !match) {
      setClock((c) => (c.phase === 'stale' && c.sec === 0 ? c : { phase: 'stale', sec: 0, now: 0 }));
      return undefined;
    }
    const tick = () => {
      const now = store.now();
      const phase = derivePhase(match, now);
      const target = phase === 'countdown' ? match.startAt : phase === 'playing' ? match.endAt : null;
      const sec = target ? Math.max(0, Math.ceil((target - now) / 1000)) : 0;
      setClock((c) => (c.phase === phase && c.sec === sec ? c : { phase, sec, now }));
    };
    tick();
    const t = setInterval(tick, CLOCK_MS);
    return () => clearInterval(t);
  }, [store, matchId, match]);

  const inMatch = Boolean(match && uid && match.players?.[uid] && !isLeft(match.players[uid]));
  const live = clock.phase === 'lobby' || clock.phase === 'countdown' || clock.phase === 'playing' || clock.phase === 'finishing';

  // Nhịp tim.
  useEffect(() => {
    if (!svc || !matchId || !inMatch || !live) return undefined;
    const beat = () => { svc.heartbeat(matchId).catch(() => {}); };
    const t = setInterval(beat, MATCH_HB_MS);
    return () => clearInterval(t);
  }, [svc, matchId, inMatch, live]);

  // Việc của chủ trận mỗi 500 ms (đọc ref để không tạo lại interval mỗi lần trận đổi).
  useEffect(() => {
    if (!svc || !matchId || !live) return undefined;
    let running = false;
    const t = setInterval(() => {
      const L = latest.current;
      const m = L.match;
      if (running || !m || !L.uid || L.matchId !== matchId) return;
      if (matchHost(m, L.store.now()) !== L.uid) return;
      const plugin = L.plugins?.[m.type] || null;
      if (!plugin && PLUGIN_REQUIRED.has(m.type)) return;
      running = true;
      svc.runHostDuties({ ...m, id: matchId }, L.uid, plugin || undefined)
        .catch(() => null)
        .finally(() => { running = false; });
    }, HOST_MS);
    return () => clearInterval(t);
  }, [svc, matchId, live]);

  // Kết quả có mình → nhận thưởng + cập nhật bảng xếp hạng, đúng một lần mỗi matchId.
  const handled = useRef(new Set());
  useEffect(() => {
    if (!svc || !matchId || !uid || match?.phase !== 'result' || !match.result?.rank?.[uid]) return;
    if (handled.current.has(matchId)) return;
    handled.current.add(matchId);
    const id = matchId;
    setReward({ matchId: id, state: 'pending', reward: null });
    (async () => {
      let state = 'none';
      let got = null;
      try {
        const c = await svc.claimReward(id);
        if (c) {
          const grant = latest.current.grant;
          if (grant) await grant(c.claimId, c.reward);
          state = 'granted';
          got = c.reward;
        }
      } catch {
        state = 'none';
      }
      if (latest.current.matchId === id) setReward({ matchId: id, state, reward: got });
      try {
        await svc.updateLeaderboard(id, latest.current.name);
      } catch { /* thử nghiệm: bỏ qua */ }
    })();
  }, [svc, matchId, uid, match]);

  const run = useCallback(async (fn) => {
    setError(null);
    try {
      return await fn();
    } catch (err) {
      setError(err?.message || 'error');
      return null;
    }
  }, []);

  const actions = useMemo(() => ({
    open: (type) => run(async () => {
      const L = latest.current;
      if (!L.svc || !roomId) throw new Error('no_room');
      const res = await L.svc.open(roomId, type, { name: L.name });
      // Đổi phòng/tài khoản trong lúc chờ mạng → không gắn trận cũ vào state mới.
      if (latest.current.svc !== L.svc || latest.current.uid !== L.uid || latest.current.roomId !== L.roomId) return res;
      dismissedRef.current.delete(res.matchId);
      setReward(null);
      setMatchId(res.matchId);
      return res;
    }),
    join: (id) => run(async () => {
      const L = latest.current;
      if (!L.svc) throw new Error('offline');
      const res = await L.svc.join(id, { name: L.name });
      if (latest.current.svc !== L.svc || latest.current.uid !== L.uid || latest.current.roomId !== L.roomId) return res;
      dismissedRef.current.delete(id);
      setReward(null);
      setMatchId(id);
      return res;
    }),
    leave: () => run(async () => {
      const L = latest.current;
      const id = L.matchId;
      if (id) dismissedRef.current.add(id);
      setMatchId(null);
      setReward(null);
      const m = L.match;
      if (L.svc && id && (!m || (m.phase !== 'result' && m.phase !== 'cancelled'))) await L.svc.leave(id);
    }),
    /** Đóng màn kết quả / trận đã hủy (không ghi gì). */
    dismiss: () => {
      const id = latest.current.matchId;
      if (id) dismissedRef.current.add(id);
      setMatchId(null);
      setReward(null);
    },
    setReady: (b) => run(() => latest.current.svc.setReady(latest.current.matchId, b)),
    start: () => run(() => latest.current.svc.start(latest.current.matchId)),
    submitScore: (s) => {
      const L = latest.current;
      if (!L.svc || !L.matchId) return Promise.resolve();
      return L.svc.submitScore(L.matchId, s).catch(() => {});
    },
    submitAnswer: (q, c) => {
      const L = latest.current;
      if (!L.svc || !L.matchId) return Promise.reject(new Error('offline'));
      return L.svc.submitAnswer(L.matchId, q, c);
    },
    /** T35 · nước Ghép Thẻ Đối Kháng: pick = {a, b} | {pass:true}. Plugin duel lấy từ tham số hoặc opt.plugins.duel. */
    submitDuelMove: (pick, plugin) => {
      const L = latest.current;
      if (!L.svc || !L.matchId) return Promise.reject(new Error('offline'));
      return L.svc.submitDuelMove(L.matchId, pick, plugin || L.plugins?.duel || undefined);
    },
    refreshLeaderboard: (type) => run(async () => {
      const L = latest.current;
      if (!L.svc || !MATCH_TYPES[type]) return [];
      const list = await L.svc.topLeaderboard(type, 10);
      setLeaderboard((prev) => ({ ...prev, [type]: list }));
      return list;
    }),
  }), [run, roomId]);

  const nowFn = useMemo(() => (store ? () => store.now() : null), [store]);
  const now = store && matchId && match ? clock.now || store.now() : 0;
  const msLeft = clock.sec * 1000;
  const isHost = Boolean(match && uid && matchHost(match, store ? store.now() : 0) === uid);
  const mySeat = match && uid && match.players?.[uid] && !isLeft(match.players[uid]) ? match.players[uid].seat : null;

  const result = useMemo(() => {
    if (!match || match.phase !== 'result' || !match.result?.rank) return null;
    const players = match.players || {};
    const rank = Object.entries(match.result.rank)
      .map(([u, r]) => ({ uid: u, r: r.r, s: r.s, t: r.t, n: players[u]?.n || 'Nhà Khám Phá' }))
      .sort((a, b) => a.r - b.r || (a.uid < b.uid ? -1 : 1));
    const myRank = uid ? rank.find((row) => row.uid === uid) || null : null;
    return { rank, myRank, reward: reward && reward.matchId === matchId ? reward : null };
  }, [match, uid, reward, matchId]);

  return {
    lobbies,
    matchId,
    match,
    phase: matchId ? (match ? clock.phase : 'stale') : 'stale',
    msLeft,
    now,
    nowFn,
    isHost,
    mySeat,
    result,
    error,
    actions,
    leaderboard,
  };
}
