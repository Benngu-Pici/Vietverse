// Chat trong /game3d (docs/specs/T31.md mục 3).
// Chỉ đăng ký: kênh vùng hiện tại + watchConversations + DM đang mở + friends.watch (để biết ai là bạn / đã chặn).
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { activeChannel, bubblesFrom, chatViewReducer, initialChatView, totalUnread } from '../logic/chatView.js';

const EMPTY = Object.freeze([]);
const EMPTY_FRIENDS = Object.freeze({ friends: {}, blocks: {} });

/**
 * @param {Online|null} online
 * @param {{ uid:string, name:string, regionId:string }} me
 */
export function useChat(online, me) {
  const uid = me?.uid || null;
  const regionId = me?.regionId || '';
  const nameRef = useRef(me?.name || '');
  nameRef.current = me?.name || '';

  const [view, dispatch] = useReducer(chatViewReducer, regionId, initialChatView);
  const [regionMsgs, setRegionMsgs] = useState(EMPTY);
  const [dmMsgs, setDmMsgs] = useState(EMPTY);
  const [teamMsgs, setTeamMsgs] = useState(EMPTY);
  const teamId = me?.teamId || null;
  const [conversations, setConversations] = useState(EMPTY);
  const [social, setSocial] = useState(EMPTY_FRIENDS);
  const [error, setError] = useState(null);
  const [bubbles, setBubbles] = useState({});

  // Đổi vùng → đổi kênh.
  useEffect(() => {
    if (regionId) dispatch({ type: 'region', regionId });
  }, [regionId]);

  // Kênh vùng hiện tại.
  useEffect(() => {
    setRegionMsgs(EMPTY);
    if (!online || !uid || !regionId) return undefined;
    let active = true;
    const channel = `region:${regionId}`;
    const off = online.chat.watchRegion(regionId, (msgs) => {
      if (!active || online.store.uid() !== uid) return;
      setRegionMsgs(msgs);
      dispatch({ type: 'messages', channel, messages: msgs, me: uid });
      setBubbles(bubblesFrom(msgs, online.store.now()));
    });
    return () => {
      active = false;
      off();
    };
  }, [online, uid, regionId]);

  // Danh sách hội thoại + bạn bè/chặn.
  useEffect(() => {
    setConversations(EMPTY);
    setSocial(EMPTY_FRIENDS);
    if (!online || !uid) return undefined;
    let active = true;
    const offConv = online.chat.watchConversations((list) => {
      if (active && online.store.uid() === uid) setConversations(list);
    });
    const offFriends = online.friends.watch((s) => {
      if (active && online.store.uid() === uid) setSocial({ friends: s.friends || {}, blocks: s.blocks || {} });
    });
    return () => {
      active = false;
      offConv();
      offFriends();
    };
  }, [online, uid]);

  // DM đang mở.
  const dmWith = view.dmWith;
  useEffect(() => {
    setDmMsgs(EMPTY);
    if (!online || !uid || !dmWith) return undefined;
    let active = true;
    const channel = `dm:${dmWith}`;
    const off = online.chat.watchDm(dmWith, (msgs) => {
      if (!active || online.store.uid() !== uid) return;
      setDmMsgs(msgs);
      dispatch({ type: 'messages', channel, messages: msgs, me: uid });
    });
    return () => {
      active = false;
      off();
    };
  }, [online, uid, dmWith]);

  // T33 · kênh đội (chỉ khi đang có đội). watchTeam kiểm thành viên trước khi gắn listener.
  useEffect(() => {
    dispatch({ type: 'team', teamId });
    setTeamMsgs(EMPTY);
    if (!online || !uid || !teamId || !online.chat.watchTeam) return undefined;
    let active = true;
    let off = null;
    const channel = `team:${teamId}`;
    online.chat.watchTeam(teamId, (msgs) => {
      if (!active || online.store.uid() !== uid) return;
      setTeamMsgs(msgs);
      dispatch({ type: 'messages', channel, messages: msgs, me: uid });
    }).then((unsub) => {
      if (active) off = unsub;
      else unsub();
    }).catch(() => { /* không còn là thành viên */ });
    return () => {
      active = false;
      off?.();
    };
  }, [online, uid, teamId]);

  // Đang xem DM và panel mở → đánh dấu đã đọc khi có tin mới.
  const viewingDm = view.open && view.tab === 'friends' && dmWith;
  const lastDmAt = dmMsgs.length ? dmMsgs[dmMsgs.length - 1].at : 0;
  const convUnread = conversations.some((c) => c.uid === dmWith && c.unread);
  useEffect(() => {
    if (!online || !viewingDm || !convUnread) return;
    online.chat.markRead(dmWith).catch(() => {});
  }, [online, viewingDm, dmWith, lastDmAt, convUnread]);

  // Lỗi tự ẩn sau 4 s.
  useEffect(() => {
    if (!error) return undefined;
    const t = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const channel = activeChannel(view);
  const messages = channel?.startsWith('region:') ? regionMsgs
    : channel?.startsWith('dm:') ? dmMsgs
      : channel?.startsWith('team:') ? teamMsgs : EMPTY;

  const send = useCallback(async (text) => {
    if (!online) return false;
    setError(null);
    try {
      if (view.tab === 'region') await online.chat.sendRegion(view.regionId, text, nameRef.current);
      else if (view.tab === 'friends' && view.dmWith) await online.chat.sendDm(view.dmWith, text);
      else if (view.tab === 'team' && view.teamId) await online.chat.sendTeam(view.teamId, text, nameRef.current);
      else return false;
      return true;
    } catch (err) {
      const code = err?.message || 'error';
      if (code === 'too_fast') setError(`too_fast:${Math.max(1, Math.ceil((err.retryInMs || 1000) / 1000))}`);
      else if (code !== 'empty') setError(code);
      return false;
    }
  }, [online, view.tab, view.regionId, view.dmWith, view.teamId]);

  const report = useCallback(async (r) => {
    if (!online) return null;
    try {
      return await online.chat.report(r);
    } catch (err) {
      setError(err?.message || 'error');
      return null;
    }
  }, [online]);

  const block = useCallback(async (target) => {
    if (!online) return;
    try {
      await online.friends.block(target);
    } catch (err) {
      setError(err?.message || 'error');
    }
  }, [online]);

  const addFriend = useCallback(async (target) => {
    if (!online) return null;
    try {
      return await online.friends.send(target);
    } catch (err) {
      setError(err?.message || 'error');
      return null;
    }
  }, [online]);

  const unread = useMemo(() => {
    const active = view.open ? channel : null;
    const dmUnread = conversations.filter((c) => c.unread && `dm:${c.uid}` !== active && !view.unread[`dm:${c.uid}`]).length;
    return totalUnread(view) + dmUnread;
  }, [view, channel, conversations]);

  return {
    view,
    dispatch,
    channel,
    messages,
    conversations,
    friends: social.friends,
    blocks: social.blocks,
    unread,
    send,
    error,
    report,
    block,
    addFriend,
    bubbles,
  };
}
