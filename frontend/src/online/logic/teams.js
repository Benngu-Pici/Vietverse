// Logic thuần cho đội (docs/specs/T23.md mục 3, docs/specs/T33.md mục 3).
// Không import firebase/react/three: chạy được bằng node --test.
import { TEAM_INVITE_TTL_MS, TEAM_MAX } from '../config.js';

const asMap = (v) => (v && typeof v === 'object' ? v : {});
const FALLBACK_NAME = 'Nhà Khám Phá';

/** Người lên làm đội trưởng khi `leavingUid` rời: j nhỏ nhất trong số còn lại, hòa → uid nhỏ hơn. null nếu không còn ai. */
export function nextLeader(members, leavingUid) {
  let best = null;
  let bestJ = Infinity;
  for (const [uid, m] of Object.entries(asMap(members))) {
    if (uid === leavingUid) continue;
    const j = Number(m?.j);
    const jj = Number.isFinite(j) ? j : Infinity;
    if (best === null || jj < bestJ || (jj === bestJ && uid < best)) {
      best = uid;
      bestJ = jj;
    }
  }
  return best;
}

/** Ghế trống nhỏ nhất trong 0..max-1, -1 nếu đầy. */
export function freeTeamSlot(slots, max = TEAM_MAX) {
  const s = asMap(slots);
  for (let i = 0; i < max; i += 1) {
    if (s[i] === undefined || s[i] === null || s[i] === '') return i;
  }
  return -1;
}

/** @returns {boolean} invite tồn tại và at > now - TEAM_INVITE_TTL_MS */
export function inviteValid(invite, now) {
  if (!invite || typeof invite !== 'object') return false;
  const at = Number(invite.at);
  if (!Number.isFinite(at)) return false;
  return at > now - TEAM_INVITE_TTL_MS;
}

/**
 * @param {{ team:object|null, me:string, target:string, targetTeamId:string|null, now:number }} s
 * @returns {{ ok:boolean, reason:'no_team'|'not_leader'|'self'|'already_member'|'target_in_team'|'full'|'pending'|null }}
 */
export function canInvite(s = {}) {
  const { team, me, target, targetTeamId, now } = s;
  const no = (reason) => ({ ok: false, reason });
  if (!team || typeof team !== 'object') return no('no_team');
  if (team.leader !== me) return no('not_leader');
  if (!target || target === me) return no('self');
  const members = asMap(team.members);
  if (members[target]) return no('already_member');
  if (targetTeamId) return no('target_in_team');
  if (Object.keys(members).length >= TEAM_MAX) return no('full');
  if (inviteValid(asMap(team.invites)[target], now)) return no('pending');
  return { ok: true, reason: null };
}

/** Danh sách thành viên đã sắp theo slot: [{ uid, name, slot, isLeader, room }]. */
export function teamRoster(team) {
  if (!team || typeof team !== 'object') return [];
  return Object.entries(asMap(team.members))
    .map(([uid, m]) => ({
      uid,
      name: (m && typeof m.n === 'string' && m.n) || FALLBACK_NAME,
      slot: Number.isFinite(Number(m?.slot)) ? Number(m.slot) : TEAM_MAX,
      isLeader: team.leader === uid,
      room: m && typeof m.room === 'string' && m.room ? m.room : null,
    }))
    .sort((a, b) => a.slot - b.slot || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0));
}

/** Chữ cái đầu của tên, in hoa, giữ dấu tiếng Việt. */
function initialOf(name) {
  const clean = String(name ?? '').normalize('NFC').trim();
  const first = [...clean][0];
  if (!first) return '?';
  return first.toLocaleUpperCase('vi');
}

/**
 * Chấm đồng đội cho minimap: chỉ thành viên đội (trừ mình) có trong `poses` (tức đang cùng phòng).
 * @param {{uid:string, name:string}[]} roster @param {Record<string,{x:number, z:number}>} poses @param {string} me
 * @returns {{ uid:string, name:string, initial:string, x:number, z:number }[]}
 */
export function teammateDots(roster, poses, me) {
  if (!Array.isArray(roster) || !poses || typeof poses !== 'object') return [];
  const out = [];
  for (const r of roster) {
    if (!r || !r.uid || r.uid === me) continue;
    const p = poses[r.uid];
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
    const name = r.name || FALLBACK_NAME;
    out.push({ uid: r.uid, name, initial: initialOf(name), x: p.x, z: p.z });
  }
  return out;
}

/** Phòng ưu tiên khi vào: các `room` khác rỗng của đồng đội (trừ mình), loại trùng, sắp theo số người đội trong phòng giảm dần. */
export function teammateRooms(roster, me) {
  if (!Array.isArray(roster)) return [];
  const counts = new Map();
  for (const r of roster) {
    if (!r || r.uid === me || typeof r.room !== 'string' || !r.room) continue;
    counts.set(r.room, (counts.get(r.room) || 0) + 1);
  }
  // Sort ổn định: hòa thì giữ thứ tự xuất hiện trong roster (theo slot).
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([room]) => room);
}
