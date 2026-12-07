// Chọn phòng kp-1..kp-N tương thích logic frontend/src/online/logic/roomPick.js.
import { MAX_ROOMS_CAP, ROOM_KEY_RE, ROOM_PREFIX, ROOM_SEATS_MAX, clampInt } from './config.js';

/**
 * Chọn mã phòng tốt nhất từ danh sách phòng Colyseus đang hoạt động.
 * Ưu tiên:
 * 1) Phòng trong `preferRoomIds` còn chỗ (đồng đội hoặc phòng cũ khi nối lại).
 * 2) Phòng đã có người chơi nhưng chưa đầy (ít chỗ trống còn lại nhất hoặc số thứ tự nhỏ nhất để gặp nhau).
 * 3) Phòng trống có số thứ tự nhỏ nhất `kp-1..kp-maxRooms`.
 *
 * @param {Array<{ metadata?: { roomKey?: string }, clients?: number, maxClients?: number, locked?: boolean }>} listings
 * @param {{ preferRoomIds?: string[], maxRooms?: number, maxRoomSize?: number }} [opt]
 * @returns {string | null}
 */
export function pickExploreRoomKey(listings = [], opt = {}) {
  const maxRooms = clampInt(opt.maxRooms, 1, MAX_ROOMS_CAP, 10);
  const maxRoomSize = clampInt(opt.maxRoomSize, 1, ROOM_SEATS_MAX, ROOM_SEATS_MAX);
  const byKey = new Map();

  for (const room of listings || []) {
    const key = room?.metadata?.roomKey;
    if (typeof key !== 'string' || !ROOM_KEY_RE.test(key)) continue;
    const count = Number(room.clients) || 0;
    const cap = Number(room.maxClients) > 0 ? Math.min(Number(room.maxClients), maxRoomSize) : maxRoomSize;
    const locked = Boolean(room.locked);
    byKey.set(key, { key, count, cap, locked });
  }

  const isAvailable = (key) => {
    const info = byKey.get(key);
    if (!info) return true;
    return !info.locked && info.count < info.cap;
  };

  // 1) Ưu tiên phòng đồng đội / phòng cũ
  if (Array.isArray(opt.preferRoomIds)) {
    for (const raw of opt.preferRoomIds) {
      if (typeof raw !== 'string' || !ROOM_KEY_RE.test(raw)) continue;
      const num = Number(raw.slice(ROOM_PREFIX.length));
      if (!Number.isInteger(num) || num < 1 || num > maxRooms) continue;
      if (isAvailable(raw)) return raw;
    }
  }

  // 2) Phòng đang có người nhưng chưa đầy (ưu tiên phòng đông hơn trước để tụ nhóm)
  let bestPopulated = null;
  for (let i = 1; i <= maxRooms; i += 1) {
    const key = `${ROOM_PREFIX}${i}`;
    const info = byKey.get(key);
    if (!info || info.locked || info.count <= 0 || info.count >= info.cap) continue;
    if (!bestPopulated || info.count > bestPopulated.count) {
      bestPopulated = info;
    }
  }
  if (bestPopulated) return bestPopulated.key;

  // 3) Phòng trống đầu tiên
  for (let i = 1; i <= maxRooms; i += 1) {
    const key = `${ROOM_PREFIX}${i}`;
    if (isAvailable(key)) return key;
  }

  return null;
}
