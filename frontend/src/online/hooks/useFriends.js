// Danh bạ + trạng thái (docs/specs/T20.md mục 4).
import { useEffect, useMemo, useRef, useState } from 'react';
import { sortFriends } from '../logic/friends.js';

const EMPTY_STATE = Object.freeze({ friends: {}, incoming: {}, outgoing: {}, blocks: {} });
const FALLBACK_NAME = 'Nhà Khám Phá';

/**
 * @param {Online|null} online
 */
export function useFriends(online) {
  const [state, setState] = useState(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [profiles, setProfiles] = useState({});
  const [presence, setPresence] = useState({});
  const [error, setError] = useState(null);

  // 1) Bốn nhánh của mình.
  useEffect(() => {
    setState(EMPTY_STATE);
    setReady(false);
    setProfiles({});
    setPresence({});
    setError(null);
    if (!online) return undefined;
    let active = true;
    let off = () => {};
    try {
      off = online.friends.watch((s) => {
        if (!active) return;
        setState(s);
        setReady(true);
      });
    } catch (err) {
      setError(err?.message || 'error');
    }
    return () => {
      active = false;
      off();
    };
  }, [online]);

  // 2) Hồ sơ (bạn + lời mời đi + đã chặn) và hiện diện (chỉ bạn bè), huỷ khi không còn cần.
  const profileUids = useMemo(() => {
    const set = new Set([...Object.keys(state.friends), ...Object.keys(state.outgoing), ...Object.keys(state.blocks)]);
    return [...set].sort().join('|');
  }, [state]);
  const friendUids = useMemo(() => Object.keys(state.friends).sort().join('|'), [state]);
  const profileSubs = useRef(new Map());
  const presenceSubs = useRef(new Map());

  useEffect(() => {
    if (!online) return undefined;
    const wanted = new Set(profileUids ? profileUids.split('|') : []);
    const subs = profileSubs.current;
    for (const [uid, off] of subs) {
      if (!wanted.has(uid)) {
        off();
        subs.delete(uid);
        setProfiles((prev) => {
          if (!(uid in prev)) return prev;
          const next = { ...prev };
          delete next[uid];
          return next;
        });
      }
    }
    for (const uid of wanted) {
      if (subs.has(uid)) continue;
      subs.set(uid, online.profile.subscribeProfile(uid, (p) => {
        setProfiles((prev) => ({ ...prev, [uid]: p }));
      }));
    }
    return undefined;
  }, [online, profileUids]);

  useEffect(() => {
    if (!online) return undefined;
    const wanted = new Set(friendUids ? friendUids.split('|') : []);
    const subs = presenceSubs.current;
    for (const [uid, off] of subs) {
      if (!wanted.has(uid)) {
        off();
        subs.delete(uid);
        setPresence((prev) => {
          if (!(uid in prev)) return prev;
          const next = { ...prev };
          delete next[uid];
          return next;
        });
      }
    }
    for (const uid of wanted) {
      if (subs.has(uid)) continue;
      subs.set(uid, online.presence.watch(uid, (s) => {
        setPresence((prev) => ({ ...prev, [uid]: s }));
      }));
    }
    return undefined;
  }, [online, friendUids]);

  // Huỷ toàn bộ khi đổi `online` hoặc unmount.
  useEffect(() => {
    const pSubs = profileSubs.current;
    const prSubs = presenceSubs.current;
    return () => {
      for (const off of pSubs.values()) off();
      for (const off of prSubs.values()) off();
      pSubs.clear();
      prSubs.clear();
    };
  }, [online]);

  const list = useMemo(() => sortFriends(Object.keys(state.friends).map((uid) => {
    const p = profiles[uid];
    const s = presence[uid];
    return {
      uid,
      name: p?.name || FALLBACK_NAME,
      friendCode: p?.friendCode || null,
      avatar: p?.avatar || null,
      status: s?.status || 'offline',
      roomId: s?.roomId || null,
    };
  })), [state.friends, profiles, presence]);

  const incomingList = useMemo(() => Object.entries(state.incoming)
    .map(([uid, req]) => ({ uid, name: req?.name || FALLBACK_NAME, at: req?.at || 0 }))
    .sort((a, b) => b.at - a.at), [state.incoming]);

  const outgoingList = useMemo(() => Object.entries(state.outgoing)
    .map(([uid, req]) => ({ uid, name: profiles[uid]?.name || FALLBACK_NAME, at: req?.at || 0 }))
    .sort((a, b) => b.at - a.at), [state.outgoing, profiles]);

  const blockedList = useMemo(() => Object.entries(state.blocks)
    .map(([uid, b]) => ({ uid, name: profiles[uid]?.name || FALLBACK_NAME, at: b?.at || 0 }))
    .sort((a, b) => b.at - a.at), [state.blocks, profiles]);

  return {
    ready,
    state,
    list,
    incomingList,
    outgoingList,
    blockedList,
    actions: online ? online.friends : null,
    error,
  };
}
