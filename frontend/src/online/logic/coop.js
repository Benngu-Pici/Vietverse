// Logic thuần thử thách hợp tác (docs/specs/T24.md mục 1).
// Không import firebase/react/three: chạy được bằng node --test (mô phỏng headless).
import { STONE_LANTERNS } from '../../game/world/puzzleActivity.js';

/** @typedef {{ id:string, x:number, z:number }} CoopSite */
/** @typedef {{ id:string, title:string, region:string, sites:CoopSite[], required:number, windowMs:number, range:number,
 *              reward:{coins:number, exp:number} }} CoopChallenge */

export const COOP_REWARD = Object.freeze({ coins: 30, exp: 20 }); // mỗi thành viên tham gia nhận đủ (Q1)
export const COOP_RESULT_COOLDOWN_MS = 60000; // sau 60 s lượt khác làm lại được (thưởng vẫn 1 lần/ngày/UID)
// Bãi trống phía tây-nam bến Làng: walkable, regionAt 'lang', cách NPC/Sạp/Trống Đồng > 4 m.
export const COOP_CHEST = Object.freeze({ x: -6, z: 8 });

export const COOP_CHALLENGES = [
  {
    id: 'coop-den-da',
    title: 'Thắp 3 Trụ Đèn Đá cùng lúc',
    region: 'doi-truc',
    sites: STONE_LANTERNS.map(({ id, x, z }) => ({ id, x, z })),
    required: 3,
    windowMs: 10000,
    range: 1.9,
    reward: COOP_REWARD,
  },
  {
    id: 'coop-ruong-dong-tam',
    title: 'Rương Đồng Tâm',
    region: 'lang',
    sites: [
      { id: 'trai', x: COOP_CHEST.x - 0.8, z: COOP_CHEST.z },
      { id: 'phai', x: COOP_CHEST.x + 0.8, z: COOP_CHEST.z },
    ],
    required: 2,
    windowMs: 5000,
    range: 1.6,
    reward: COOP_REWARD,
  },
];

export const COOP_BY_ID = Object.fromEntries(COOP_CHALLENGES.map((c) => [c.id, c]));

/** Danh sách phẳng mọi site (thứ tự cố định = bit trong litMask của CoopSites). */
export const COOP_SITE_LIST = COOP_CHALLENGES.flatMap((c) => c.sites.map((s) => ({ challengeId: c.id, id: s.id, x: s.x, z: s.z })));

/** Bitmask site đã có người: bit i ↔ COOP_SITE_LIST[i]. @param {Record<string,string[]>} litByChallenge */
export function coopLitMask(litByChallenge) {
  let mask = 0;
  COOP_SITE_LIST.forEach((s, i) => {
    if (litByChallenge?.[s.challengeId]?.includes(s.id)) mask |= 1 << i;
  });
  return mask;
}

/** Thử thách + site gần nhất trong `range` của vị trí. @returns {{ challenge, site }|null} */
export function coopSiteNear(x, z) {
  let best = null;
  let bestD = Infinity;
  for (const challenge of COOP_CHALLENGES) {
    for (const site of challenge.sites) {
      const d = Math.hypot(x - site.x, z - site.z);
      if (d < challenge.range && d < bestD) {
        bestD = d;
        best = { challenge, site };
      }
    }
  }
  return best;
}

/** Điều kiện hiện nút: đang có đội và số đồng đội cùng phòng (gồm mình) ≥ required. */
export function coopAvailable(challenge, teamInRoomCount) {
  if (!challenge || !Number.isFinite(challenge.required)) return false;
  return Number(teamInRoomCount) >= challenge.required;
}

/**
 * @param {CoopChallenge} ch
 * @param {Record<string,{site:string, at:number}>|null} acts   uid → lần bấm gần nhất
 * @param {{ now:number, teamUids:string[] }} ctx
 * @returns {{ done:boolean, participants:string[], litSites:string[] }}
 */
export function evaluateCoop(ch, acts, ctx = {}) {
  const out = { done: false, participants: [], litSites: [] };
  if (!ch || !Array.isArray(ch.sites) || !acts || typeof acts !== 'object') return out;
  const now = Number(ctx.now);
  const team = new Set(Array.isArray(ctx.teamUids) ? ctx.teamUids : []);
  const siteIds = new Set(ch.sites.map((s) => s.id));
  const from = now - ch.windowMs;
  const lit = new Set();
  const participants = [];
  // Mỗi uid chỉ có 1 act (act mới nhất) → tính đúng 1 site; mọi uid hợp lệ đều được gán vào site của mình.
  for (const uid of Object.keys(acts).sort()) {
    if (!team.has(uid)) continue;
    const act = acts[uid];
    if (!act || typeof act !== 'object' || !siteIds.has(act.site)) continue;
    const at = Number(act.at);
    if (!Number.isFinite(at) || at < from) continue;
    lit.add(act.site);
    participants.push(uid);
  }
  out.litSites = ch.sites.map((s) => s.id).filter((id) => lit.has(id));
  out.participants = participants;
  out.done = out.litSites.length === ch.sites.length;
  return out;
}

const VN_OFFSET_MS = 7 * 3600 * 1000;
const pad2 = (n) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' theo giờ Việt Nam (UTC+7) của now. */
export function dayKey(now) {
  const d = new Date(Number(now) + VN_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** `${challengeId}~${dayKey}` */
export function coopClaimId(challengeId, now) {
  return `${challengeId}~${dayKey(now)}`;
}
