// Logic kết bạn thuần (docs/specs/T20.md mục 2).
import { nameKey } from './names.js';

export const MAX_PENDING_SENT = 20; // client chặn gửi thêm khi đã có 20 lời mời chờ

const has = (map, key) => Boolean(map && typeof map === 'object' && map[key] !== undefined && map[key] !== null);

/** @returns {string} hai UID sắp tăng dần nối '_' */
export function pairId(a, b) {
  const x = String(a);
  const y = String(b);
  return x < y ? `${x}_${y}` : `${y}_${x}`;
}

/**
 * @param {{ me:string, target:string, friends:Record<string,any>, blocks:Record<string,any>,
 *           incoming:Record<string,any>, outgoing:Record<string,any> }} s
 * @returns {{ ok:boolean, action:'send'|'accept'|null, reason:'self'|'already_friends'|'blocked'|'pending'|null }}
 */
export function friendAction({ me, target, friends, blocks, incoming, outgoing }) {
  const fail = (reason) => ({ ok: false, action: null, reason });
  if (!target || target === me) return fail('self');
  if (has(friends, target)) return fail('already_friends');
  if (has(blocks, target)) return fail('blocked');
  if (has(outgoing, target)) return fail('pending');
  if (has(incoming, target)) return { ok: true, action: 'accept', reason: null };
  return { ok: true, action: 'send', reason: null };
}

/**
 * Bạn cũ đủ điều kiện nhập: có ở cả legacyMine[uid] và legacyTheirs[uid][me], không bị chặn,
 * chưa là bạn online, không phải chính mình.
 * @returns {string[]} sắp tăng dần
 */
export function pickLegacyFriends(me, legacyMine, legacyTheirs, current = {}) {
  if (!legacyMine || typeof legacyMine !== 'object') return [];
  const theirs = legacyTheirs || {};
  const friends = current.friends || {};
  const blocks = current.blocks || {};
  return Object.keys(legacyMine)
    .filter((uid) => uid && uid !== me)
    .filter((uid) => has(legacyMine, uid) && has(theirs[uid], me))
    .filter((uid) => !has(blocks, uid) && !has(friends, uid))
    .sort();
}

const STATUS_RANK = { playing: 0, online: 1, offline: 2 };

/** Sắp danh bạ: playing → online → offline, rồi theo nameKey. Trả mảng mới. */
export function sortFriends(list) {
  return [...(list || [])].sort((a, b) => {
    const ra = STATUS_RANK[a.status] ?? 2;
    const rb = STATUS_RANK[b.status] ?? 2;
    if (ra !== rb) return ra - rb;
    const ka = nameKey(a.name);
    const kb = nameKey(b.name);
    if (ka !== kb) return ka < kb ? -1 : 1;
    return a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0;
  });
}
