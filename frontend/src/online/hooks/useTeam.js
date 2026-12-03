// Đội của mình + hộp thư lời mời (docs/specs/T23.md mục 5).
// Listener hủy khi đổi `online`/unmount; bỏ callback đến muộn của uid cũ.
import { useCallback, useEffect, useMemo, useState } from 'react';

const EMPTY_TEAM = Object.freeze({ teamId: null, team: null, roster: [], isLeader: false });
const EMPTY = Object.freeze([]);

/**
 * @param {Online|null} online
 * @returns {{ team:{teamId:string|null, team:object|null}, teamId:string|null, roster:object[], isLeader:boolean,
 *             inbox:object[], ready:boolean, actions:object|null, error:string|null, run:(fn:()=>Promise)=>Promise<boolean> }}
 */
export function useTeam(online) {
  const [mine, setMine] = useState(EMPTY_TEAM);
  const [inbox, setInbox] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setMine(EMPTY_TEAM);
    setInbox(EMPTY);
    setReady(false);
    setError(null);
    if (!online?.teams) return undefined;
    const uid = online.store.uid();
    let active = true;
    const same = () => active && online.store.uid() === uid;
    const offMine = online.teams.watchMine((s) => {
      if (!same()) return;
      setMine(s || EMPTY_TEAM);
      setReady(true);
    });
    const offInbox = online.teams.watchInbox((list) => {
      if (same()) setInbox(Array.isArray(list) ? list : EMPTY);
    });
    return () => {
      active = false;
      offMine();
      offInbox();
    };
  }, [online]);

  // Lỗi tự ẩn sau 4 s.
  useEffect(() => {
    if (!error) return undefined;
    const t = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(t);
  }, [error]);

  /** Chạy một hành động đội, gom lỗi thành mã ngắn. */
  const run = useCallback(async (fn) => {
    setError(null);
    try {
      await fn();
      return true;
    } catch (err) {
      setError(err?.message || 'error');
      return false;
    }
  }, []);

  const team = useMemo(() => ({ teamId: mine.teamId, team: mine.team }), [mine.teamId, mine.team]);

  return {
    team,
    teamId: mine.teamId,
    roster: mine.roster || EMPTY,
    isLeader: Boolean(mine.isLeader),
    inbox,
    ready,
    actions: online?.teams || null,
    error,
    run,
  };
}
