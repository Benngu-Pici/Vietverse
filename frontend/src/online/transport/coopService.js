// Dịch vụ thử thách hợp tác (docs/specs/T24.md mục 3). Chỉ dùng OnlineStore.
// Không có trọng tài máy chủ: client tự đánh giá, người đầu tiên ghi result bằng transaction; rules chặn nhận trùng.
import { paths } from '../config.js';
import { COOP_RESULT_COOLDOWN_MS, coopClaimId, dayKey } from '../logic/coop.js';

const ROOM_RE = /^kp-([1-9]|1[0-9]|20)$/;
const CHALLENGE_RE = /^coop-[a-z-]+$/;
const asMap = (v) => (v && typeof v === 'object' ? v : {});

/**
 * @param {OnlineStore} store
 * @returns {CoopService} typedef ở docs/specs/T24.md mục 3
 */
export function createCoopService(store) {
  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw new Error('not_signed_in');
    return uid;
  };
  const checkIds = (roomId, challengeId) => {
    if (!ROOM_RE.test(String(roomId ?? ''))) throw new Error('invalid_room');
    if (!CHALLENGE_RE.test(String(challengeId ?? ''))) throw new Error('invalid_challenge');
  };

  const service = {
    async activate(roomId, challengeId, siteId) {
      const me = requireUid();
      checkIds(roomId, challengeId);
      const site = String(siteId ?? '').slice(0, 16);
      if (!site) throw new Error('invalid_site');
      await store.set(paths.coopActs(roomId, challengeId, me), { site, at: store.serverTimestamp() });
    },

    watch(roomId, challengeId, cb) {
      if (!ROOM_RE.test(String(roomId ?? '')) || !CHALLENGE_RE.test(String(challengeId ?? ''))) {
        queueMicrotask(() => cb({ acts: {}, result: null }));
        return () => {};
      }
      let active = true;
      const off = store.subscribe(paths.coop(roomId, challengeId), (v) => {
        if (!active) return;
        const node = asMap(v);
        cb({ acts: asMap(node.acts), result: node.result && typeof node.result === 'object' ? node.result : null });
      });
      return () => {
        active = false;
        off();
      };
    },

    async commitResult(roomId, ch, ev, teamId) {
      const me = requireUid();
      checkIds(roomId, ch?.id);
      const list = Array.isArray(ev?.participants) ? ev.participants.filter((u) => typeof u === 'string' && u) : [];
      if (!list.includes(me)) return false;
      const participants = {};
      for (const u of list) participants[u] = true;
      const now = store.now();
      const res = await store.transaction(paths.coopResult(roomId, ch.id), (current) => {
        if (current && typeof current === 'object' && Number(current.at) >= now - COOP_RESULT_COOLDOWN_MS) {
          return undefined; // đã có kết quả trong cooldown → hủy
        }
        return { at: store.serverTimestamp(), team: String(teamId ?? '').slice(0, 64), participants };
      });
      return Boolean(res && res.committed && res.value && asMap(res.value.participants)[me]);
    },

    async claim(roomId, ch) {
      const me = requireUid();
      checkIds(roomId, ch?.id);
      const now = store.now();
      const claimId = coopClaimId(ch.id, now);
      const claimPath = paths.rewardClaims(me, claimId);
      if (await store.get(claimPath)) return null;
      const result = await store.get(paths.coopResult(roomId, ch.id));
      if (!result || !asMap(result.participants)[me]) throw new Error('not_participant');
      const record = { kind: 'coop', room: roomId, challenge: ch.id, day: dayKey(now), at: store.serverTimestamp() };
      const tx = await store.transaction(claimPath, (current) => (current ? undefined : record));
      if (!tx || !tx.committed) return null;
      const reward = ch.reward || { coins: 0, exp: 0 };
      return { claimId, reward: { coins: Number(reward.coins) || 0, exp: Number(reward.exp) || 0 } };
    },

    async listClaims() {
      const me = requireUid();
      return Object.keys(asMap(await store.get(paths.rewardClaims(me)))).sort();
    },
  };
  return service;
}
