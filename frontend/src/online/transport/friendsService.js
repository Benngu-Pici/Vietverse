// Dịch vụ kết bạn (docs/specs/T20.md mục 3). Chỉ dùng OnlineStore; ghi nhiều đường dẫn bằng một update.
import { paths } from '../config.js';
import { friendAction, MAX_PENDING_SENT, pickLegacyFriends } from '../logic/friends.js';
import { DEFAULT_DISPLAY_NAME } from './profileService.js';

const asMap = (v) => (v && typeof v === 'object' ? v : {});

/** @returns {FriendsService} typedef ở docs/specs/T20.md mục 3 */
export function createFriendsService(store) {
  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw new Error('not_signed_in');
    return uid;
  };

  const readState = async (me) => {
    const [friends, blocks, incoming, outgoing] = await Promise.all([
      store.get(paths.friends(me)),
      store.get(paths.blocks(me)),
      store.get(paths.friendRequests(me)),
      store.get(paths.friendRequestsSent(me)),
    ]);
    return { friends: asMap(friends), blocks: asMap(blocks), incoming: asMap(incoming), outgoing: asMap(outgoing) };
  };

  const acceptUpdates = (me, from) => {
    const ts = store.serverTimestamp();
    return {
      [paths.friends(me, from)]: { since: ts },
      [paths.friends(from, me)]: { since: ts },
      [paths.friendRequests(me, from)]: null,
      [paths.friendRequestsSent(from, me)]: null,
      // Dọn lời mời chiều ngược lại nếu mình cũng từng gửi.
      [paths.friendRequests(from, me)]: null,
      [paths.friendRequestsSent(me, from)]: null,
    };
  };

  const service = {
    async send(targetUid) {
      const me = requireUid();
      const state = await readState(me);
      const res = friendAction({ me, target: targetUid, ...state });
      if (!res.ok) throw new Error(res.reason);
      if (res.action === 'accept') {
        await store.update(acceptUpdates(me, targetUid));
        return 'accepted';
      }
      if (Object.keys(state.outgoing).length >= MAX_PENDING_SENT) throw new Error('too_many_pending');
      const profile = await store.get(paths.profile(me));
      const name = (profile && typeof profile.name === 'string' && profile.name) || DEFAULT_DISPLAY_NAME;
      const ts = store.serverTimestamp();
      await store.update({
        [paths.friendRequests(targetUid, me)]: { name, at: ts },
        [paths.friendRequestsSent(me, targetUid)]: { at: ts },
      });
      return 'sent';
    },

    async accept(fromUid) {
      const me = requireUid();
      if (!fromUid || fromUid === me) throw new Error('self');
      const req = await store.get(paths.friendRequests(me, fromUid));
      if (!req) throw new Error('no_request');
      await store.update(acceptUpdates(me, fromUid));
    },

    async decline(fromUid) {
      const me = requireUid();
      await store.update({
        [paths.friendRequests(me, fromUid)]: null,
        [paths.friendRequestsSent(fromUid, me)]: null,
      });
    },

    async cancel(toUid) {
      const me = requireUid();
      await store.update({
        [paths.friendRequests(toUid, me)]: null,
        [paths.friendRequestsSent(me, toUid)]: null,
      });
    },

    async remove(friendUid) {
      const me = requireUid();
      await store.update({
        [paths.friends(me, friendUid)]: null,
        [paths.friends(friendUid, me)]: null,
      });
    },

    async block(uid) {
      const me = requireUid();
      if (!uid || uid === me) throw new Error('self');
      await store.update({
        [paths.blocks(me, uid)]: { at: store.serverTimestamp() },
        [paths.friends(me, uid)]: null,
        [paths.friends(uid, me)]: null,
        [paths.friendRequests(me, uid)]: null,
        [paths.friendRequestsSent(uid, me)]: null,
        [paths.friendRequests(uid, me)]: null,
        [paths.friendRequestsSent(me, uid)]: null,
      });
    },

    async unblock(uid) {
      const me = requireUid();
      await store.remove(paths.blocks(me, uid));
    },

    watch(cb) {
      const me = store.uid();
      if (!me) {
        queueMicrotask(() => cb({ friends: {}, incoming: {}, outgoing: {}, blocks: {} }));
        return () => {};
      }
      const raw = { friends: undefined, blocks: undefined, incoming: undefined, outgoing: undefined };
      let active = true;
      const emit = () => {
        if (!active || Object.values(raw).some((v) => v === undefined)) return;
        const blocks = asMap(raw.blocks);
        const incoming = {};
        for (const [uid, req] of Object.entries(asMap(raw.incoming))) {
          if (!blocks[uid]) incoming[uid] = req;
        }
        cb({ friends: asMap(raw.friends), incoming, outgoing: asMap(raw.outgoing), blocks });
      };
      const offs = [
        store.subscribe(paths.friends(me), (v) => { raw.friends = v; emit(); }),
        store.subscribe(paths.blocks(me), (v) => { raw.blocks = v; emit(); }),
        store.subscribe(paths.friendRequests(me), (v) => { raw.incoming = v; emit(); }),
        store.subscribe(paths.friendRequestsSent(me), (v) => { raw.outgoing = v; emit(); }),
      ];
      return () => {
        active = false;
        offs.forEach((off) => off());
      };
    },

    async importLegacy() {
      const me = requireUid();
      const legacyMine = await store.get(paths.legacyFriends(me)).catch(() => null);
      if (!legacyMine || typeof legacyMine !== 'object') return [];
      const candidates = Object.keys(legacyMine).filter((uid) => uid && uid !== me);
      const legacyTheirs = {};
      await Promise.all(candidates.map(async (uid) => {
        try {
          const reciprocal = await store.get(`${paths.legacyFriends(uid)}/${me}`);
          if (reciprocal !== null && reciprocal !== undefined) legacyTheirs[uid] = { [me]: reciprocal };
        } catch {
          // Lỗi quyền đọc với một người → bỏ qua người đó.
        }
      }));
      const [friends, blocks] = await Promise.all([
        store.get(paths.friends(me)),
        store.get(paths.blocks(me)),
      ]);
      const picked = pickLegacyFriends(me, legacyMine, legacyTheirs, { friends: asMap(friends), blocks: asMap(blocks) });
      if (!picked.length) return [];
      const ts = store.serverTimestamp();
      const updates = {};
      for (const uid of picked) {
        updates[paths.friends(me, uid)] = { since: ts };
        updates[paths.friends(uid, me)] = { since: ts };
      }
      await store.update(updates);
      return picked;
    },
  };
  return service;
}
