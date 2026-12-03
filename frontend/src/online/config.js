// Hằng số & dựng đường dẫn cho lớp online (docs/specs/T19.md mục 5.1).
// File thuần ES module: import được bằng Node (node --test), không đụng window/localStorage.

export const ONLINE_ROOT = 'online';
export const ONLINE_ENABLED_KEY = 'vv_online_enabled'; // localStorage '0' = tắt, khác/không có = bật

/** @typedef {{enabled:boolean, maxRoomSize:number, positionHz:number, maxRooms:number, chatHistory:number}} OnlineConfig */
export const DEFAULT_ONLINE_CONFIG = { enabled: true, maxRoomSize: 8, positionHz: 4, maxRooms: 10, chatHistory: 30 };

export const NAME_MIN = 2;
export const NAME_MAX = 24;
export const FRIEND_CODE_LENGTH = 6;
export const FRIEND_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 31 ký tự, bỏ 0 1 I L O
export const FRIEND_CODE_PREFIX = 'VV-'; // chỉ để hiển thị
export const PROFILE_SEARCH_LIMIT = 10;

// T21 · chat
export const CHAT_MAX_LEN = 240;
export const CHAT_MIN_INTERVAL_MS = 2000; // rules cũng kiểm
export const CHAT_PER_MINUTE = 20; // chỉ client
export const REGION_IDS = ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu']; // khớp REGIONS trong world/terrain.js
export const REGION_RETENTION_MS = 24 * 3600 * 1000;
export const DM_RETENTION_MS = 30 * 24 * 3600 * 1000;
export const REPORT_REASONS = ['spam', 'harass', 'inappropriate', 'other'];

// T22 · phòng & đồng bộ vị trí
export const ROOM_PREFIX = 'kp-'; // phòng 'kp-1' … 'kp-<maxRooms>'
export const ROOM_SEATS_MAX = 8; // trần cứng (rules: ghế 0..7); config.maxRoomSize ≤ 8
export const POSE_KEEPALIVE_MS = 20000; // đứng yên vẫn gửi 1 lần / 20 s
export const PLAYER_STALE_MS = 60000; // không cập nhật quá 60 s = treo
export const POSE_MIN_MOVE = 0.05; // m
export const POSE_MIN_TURN = 0.05; // rad
export const INTERP_DELAY_MS = 180;
export const INTERP_MAX_EXTRAP_MS = 250;
export const INTERP_SNAP_DIST = 8; // m — xa hơn coi là dịch chuyển, nhảy thẳng
export const WORLD_LIMIT = 80; // |x|,|z| ≤ 80

// T23 · đội
export const TEAM_MAX = 4; // rules: slots 0..3
export const TEAM_INVITE_TTL_MS = 5 * 60 * 1000;

const withChild =(base, child) => (child === undefined || child === null ? base : `${base}/${child}`);

export const paths = {
  config: () => `${ONLINE_ROOT}/config`,
  profiles: () => `${ONLINE_ROOT}/profiles`,
  profile: (uid) => `${ONLINE_ROOT}/profiles/${uid}`,
  friendCode: (code) => `${ONLINE_ROOT}/friendCodes/${code}`,
  // T29 · hiện diện
  presence: (uid) => `${ONLINE_ROOT}/presence/${uid}`,
  presenceConn: (uid, connId) => `${ONLINE_ROOT}/presence/${uid}/connections/${connId}`,
  lastSeen: (uid) => `${ONLINE_ROOT}/presence/${uid}/lastSeen`,
  // T20 · bạn bè
  friendRequests: (to, from) => withChild(`${ONLINE_ROOT}/friendRequests/${to}`, from),
  friendRequestsSent: (from, to) => withChild(`${ONLINE_ROOT}/friendRequestsSent/${from}`, to),
  friends: (uid, f) => withChild(`${ONLINE_ROOT}/friends/${uid}`, f),
  blocks: (uid, b) => withChild(`${ONLINE_ROOT}/blocks/${uid}`, b),
  legacyFriends: (uid) => `friends/${uid}`,
  // T21 · chat
  regionChat: (regionId, msgId) => withChild(`${ONLINE_ROOT}/chat/region/${regionId}`, msgId),
  dm: (pairId, msgId) => withChild(`${ONLINE_ROOT}/dm/${pairId}`, msgId),
  dmIndex: (uid, other) => withChild(`${ONLINE_ROOT}/dmIndex/${uid}`, other),
  dmRead: (uid, other) => withChild(`${ONLINE_ROOT}/dmRead/${uid}`, other),
  chatMeta: (uid) => `${ONLINE_ROOT}/chatMeta/${uid}`,
  reports: (uid, id) => withChild(`${ONLINE_ROOT}/reports/${uid}`, id),
  admins: (uid) => `${ONLINE_ROOT}/admins/${uid}`,
  // T22 · phòng
  room: (roomId) => `${ONLINE_ROOT}/rooms/${roomId}`,
  roomSeats: (roomId, seat) => withChild(`${ONLINE_ROOT}/rooms/${roomId}/seats`, seat),
  roomPlayers: (roomId, uid) => withChild(`${ONLINE_ROOT}/rooms/${roomId}/players`, uid),
  // T23 · đội
  teams: () => `${ONLINE_ROOT}/teams`,
  team: (teamId) => `${ONLINE_ROOT}/teams/${teamId}`,
  teamSlots: (teamId, slot) => withChild(`${ONLINE_ROOT}/teams/${teamId}/slots`, slot),
  teamMembers: (teamId, uid) => withChild(`${ONLINE_ROOT}/teams/${teamId}/members`, uid),
  teamInvite: (teamId, uid) => withChild(`${ONLINE_ROOT}/teams/${teamId}/invites`, uid),
  teamOf: (uid) => `${ONLINE_ROOT}/teamOf/${uid}`,
  teamInbox: (uid, teamId) => withChild(`${ONLINE_ROOT}/teamInbox/${uid}`, teamId),
  // T33 · chat đội
  teamChat: (teamId, msgId) => withChild(`${ONLINE_ROOT}/chat/team/${teamId}`, msgId),
  // T24 · hợp tác & biên nhận thưởng
  coop: (roomId, challengeId) => withChild(`${ONLINE_ROOT}/coop/${roomId}`, challengeId),
  coopActs: (roomId, challengeId, uid) => withChild(`${ONLINE_ROOT}/coop/${roomId}/${challengeId}/acts`, uid),
  coopResult: (roomId, challengeId) => `${ONLINE_ROOT}/coop/${roomId}/${challengeId}/result`,
  rewardClaims: (uid, claimId) => withChild(`${ONLINE_ROOT}/rewardClaims/${uid}`, claimId),
  // T25 · khung minigame
  lobby: (roomId, type) => withChild(`${ONLINE_ROOT}/lobbies/${roomId}`, type),
  match: (matchId, sub) => withChild(`${ONLINE_ROOT}/matches/${matchId}`, sub),
  leaderboard: (type, uid) => withChild(`${ONLINE_ROOT}/leaderboards/${type}`, uid),
};
