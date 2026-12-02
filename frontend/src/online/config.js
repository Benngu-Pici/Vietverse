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

const withChild = (base, child) => (child === undefined || child === null ? base : `${base}/${child}`);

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
};
