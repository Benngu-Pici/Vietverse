// Dịch vụ đội (docs/specs/T23.md mục 4, docs/specs/T33.md mục 2). Chỉ dùng OnlineStore.
// Ghi nhiều đường dẫn bằng một update; chiếm ghế bằng transaction.
import { ROOM_PREFIX, paths } from '../config.js';
import { canInvite, freeTeamSlot, inviteValid, nextLeader, teamRoster } from '../logic/teams.js';
import { sanitizeDisplayName } from '../logic/names.js';
import { DEFAULT_DISPLAY_NAME } from './profileService.js';

const MAX_SEAT_ATTEMPTS = 3;
const ROOM_RE = new RegExp(`^${ROOM_PREFIX}([1-9]|1[0-9]|20)$`);

const asMap = (v) => (v && typeof v === 'object' ? v : {});

/**
 * @param {OnlineStore} store
 * @returns {TeamService} typedef ở docs/specs/T23.md mục 4
 */
export function createTeamService(store) {
  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw new Error('not_signed_in');
    return uid;
  };

  /** Tên hiển thị 1–24 ký tự: ưu tiên tên truyền vào, rồi hồ sơ công khai. */
  const displayName = async (me, name) => {
    const given = sanitizeDisplayName(name).value;
    if (given) return given;
    const profile = await store.get(paths.profile(me)).catch(() => null);
    return sanitizeDisplayName(profile?.name).value || DEFAULT_DISPLAY_NAME;
  };

  const myTeamId = async (me) => {
    const v = await store.get(paths.teamOf(me));
    return typeof v === 'string' && v ? v : null;
  };

  const service = {
    async create(name) {
      const me = requireUid();
      if (await myTeamId(me)) throw new Error('already_in_team');
      const n = await displayName(me, name);
      const teamId = store.newKey(paths.teams());
      const ts = store.serverTimestamp();
      await store.update({
        [paths.team(teamId)]: {
          leader: me,
          createdAt: ts,
          slots: { 0: me },
          members: { [me]: { n, j: ts, slot: 0 } },
        },
        [paths.teamOf(me)]: teamId,
      });
      return teamId;
    },

    async invite(targetUid) {
      const me = requireUid();
      const teamId = await myTeamId(me);
      const team = teamId ? await store.get(paths.team(teamId)) : null;
      const targetTeamId = targetUid && targetUid !== me ? await myTeamId(targetUid).catch(() => null) : null;
      const res = canInvite({ team, me, target: targetUid, targetTeamId, now: store.now() });
      if (!res.ok) throw new Error(res.reason);
      const fromName = asMap(team.members)[me]?.n || (await displayName(me));
      const ts = store.serverTimestamp();
      await store.update({
        [paths.teamInvite(teamId, targetUid)]: { from: me, at: ts },
        [paths.teamInbox(targetUid, teamId)]: { from: me, fromName, at: ts },
      });
    },

    async accept(teamId) {
      const me = requireUid();
      if (!teamId) throw new Error('invite_expired');
      if (await myTeamId(me)) throw new Error('already_in_team');
      let team = await store.get(paths.team(teamId));
      if (!team || !inviteValid(asMap(team.invites)[me], store.now())) throw new Error('invite_expired');
      const n = await displayName(me);
      let slot = -1;
      for (let attempt = 0; attempt < MAX_SEAT_ATTEMPTS; attempt += 1) {
        if (attempt > 0) {
          // eslint-disable-next-line no-await-in-loop
          team = await store.get(paths.team(teamId));
          if (!team) throw new Error('invite_expired');
        }
        const free = freeTeamSlot(team.slots);
        if (free < 0) throw new Error('team_full');
        // eslint-disable-next-line no-await-in-loop
        const tx = await store.transaction(paths.teamSlots(teamId, free), (current) => {
          if (current === null || current === undefined || current === me) return me;
          return undefined; // ghế vừa có người khác lấy
        });
        if (tx && tx.committed && tx.value === me) {
          slot = free;
          break;
        }
      }
      if (slot < 0) throw new Error('team_full');
      await store.update({
        [paths.teamMembers(teamId, me)]: { n, j: store.serverTimestamp(), slot },
        [paths.teamOf(me)]: teamId,
        [paths.teamInvite(teamId, me)]: null,
        [paths.teamInbox(me, teamId)]: null,
      });
    },

    async decline(teamId) {
      const me = requireUid();
      if (!teamId) return;
      await store.update({
        [paths.teamInvite(teamId, me)]: null,
        [paths.teamInbox(me, teamId)]: null,
      });
    },

    async leave() {
      const me = requireUid();
      const teamId = await myTeamId(me);
      if (!teamId) return;
      const team = await store.get(paths.team(teamId)).catch(() => null);
      const members = asMap(team?.members);
      const mine = members[me];
      if (!team || !mine) {
        await store.remove(paths.teamOf(me));
        return;
      }
      const others = Object.keys(members).filter((u) => u !== me);
      if (!others.length) {
        await store.update({ [paths.team(teamId)]: null, [paths.teamOf(me)]: null });
        return;
      }
      const updates = {
        [paths.teamMembers(teamId, me)]: null,
        [paths.teamOf(me)]: null,
      };
      if (Number.isInteger(mine.slot) && asMap(team.slots)[mine.slot] === me) {
        updates[paths.teamSlots(teamId, mine.slot)] = null;
      }
      if (team.leader === me) updates[`${paths.team(teamId)}/leader`] = nextLeader(members, me);
      await store.update(updates);
    },

    async kick(uid) {
      const me = requireUid();
      const teamId = await myTeamId(me);
      const team = teamId ? await store.get(paths.team(teamId)) : null;
      if (!team) throw new Error('no_team');
      if (team.leader !== me) throw new Error('not_leader');
      if (!uid || uid === me) throw new Error('self');
      const member = asMap(team.members)[uid];
      if (!member) return;
      const updates = { [paths.teamMembers(teamId, uid)]: null };
      if (Number.isInteger(member.slot) && asMap(team.slots)[member.slot] === uid) {
        updates[paths.teamSlots(teamId, member.slot)] = null;
      }
      await store.update(updates);
    },

    /** T33: ghi/xóa members/me/room nếu đang có đội; không có đội → no-op. */
    async setMyRoom(roomId) {
      const me = store.uid();
      if (!me) return;
      const teamId = await myTeamId(me).catch(() => null);
      if (!teamId) return;
      const member = await store.get(paths.teamMembers(teamId, me)).catch(() => null);
      if (!member) return; // đã bị mời ra: không tạo lại bản ghi thành viên
      const value = typeof roomId === 'string' && ROOM_RE.test(roomId) ? roomId : null;
      await store.update({ [`${paths.teamMembers(teamId, me)}/room`]: value });
    },

    watchMine(cb) {
      const me = store.uid();
      const empty = { teamId: null, team: null, roster: [], isLeader: false };
      if (!me) {
        queueMicrotask(() => cb(empty));
        return () => {};
      }
      let active = true;
      let offTeam = null;
      let currentId = null;
      const stopTeam = () => {
        try { offTeam?.(); } catch { /* đã huỷ */ }
        offTeam = null;
      };
      const offOf = store.subscribe(paths.teamOf(me), (v) => {
        if (!active) return;
        const teamId = typeof v === 'string' && v ? v : null;
        if (teamId === currentId && offTeam) return;
        stopTeam();
        currentId = teamId;
        if (!teamId) {
          cb(empty);
          return;
        }
        offTeam = store.subscribe(paths.team(teamId), (team) => {
          if (!active || currentId !== teamId) return;
          if (!team || !asMap(team.members)[me]) {
            // Đội không còn chứa mình (bị mời ra / đội giải tán) → tự dọn teamOf.
            stopTeam();
            currentId = null;
            store.get(paths.teamOf(me))
              .then((cur) => (cur === teamId ? store.remove(paths.teamOf(me)) : null))
              .catch(() => {});
            cb(empty);
            return;
          }
          cb({ teamId, team, roster: teamRoster(team), isLeader: team.leader === me });
        });
      });
      return () => {
        active = false;
        stopTeam();
        offOf();
      };
    },

    watchInbox(cb) {
      const me = store.uid();
      if (!me) {
        queueMicrotask(() => cb([]));
        return () => {};
      }
      let active = true;
      const off = store.subscribe(paths.teamInbox(me), (v) => {
        if (!active) return;
        const now = store.now();
        const list = [];
        const expired = {};
        for (const [teamId, inv] of Object.entries(asMap(v))) {
          if (inviteValid(inv, now)) {
            list.push({
              teamId,
              from: typeof inv.from === 'string' ? inv.from : '',
              fromName: typeof inv.fromName === 'string' && inv.fromName ? inv.fromName : DEFAULT_DISPLAY_NAME,
              at: Number(inv.at) || 0,
            });
          } else {
            expired[paths.teamInbox(me, teamId)] = null;
          }
        }
        list.sort((a, b) => b.at - a.at);
        cb(list);
        // Dọn lời mời hết hạn trong hộp thư của mình (rules: chính chủ được xóa).
        if (Object.keys(expired).length) store.update(expired).catch(() => {});
      });
      return () => {
        active = false;
        off();
      };
    },
  };
  return service;
}
