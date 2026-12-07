// Chọn phòng và ghế trống (docs/specs/T22.md mục 3). Logic thuần.
import { PLAYER_STALE_MS, ROOM_PREFIX, ROOM_SEATS_MAX } from '../config.js';

const isLive = (p, now, staleMs) => p && typeof p === 'object' && now - (Number(p.at) || 0) <= staleMs;

const sizeOf = (maxSize) => Math.max(1, Math.min(ROOM_SEATS_MAX, Math.floor(Number(maxSize) || ROOM_SEATS_MAX)));

/** Số thứ tự phòng 'kp-12' → 12 (không khớp → Infinity). */
export function roomNumber(roomId) {
  const s = String(roomId ?? '');
  if (!s.startsWith(ROOM_PREFIX)) return Infinity;
  const n = Number(s.slice(ROOM_PREFIX.length));
  return Number.isInteger(n) ? n : Infinity;
}

/** Số người chơi không treo trong phòng. */
export function liveCount(players, { now, staleMs = PLAYER_STALE_MS } = {}) {
  if (!players || typeof players !== 'object') return 0;
  let n = 0;
  for (const p of Object.values(players)) if (isLive(p, now, staleMs)) n += 1;
  return n;
}

/**
 * Ghế trống: số nhỏ nhất trong [0, maxSize) không bị chiếm bởi người chơi không treo.
 * @param {Record<string,RoomPlayer>|null} players @returns {number} -1 nếu đầy
 */
export function freeSeat(players, { maxSize, now, staleMs = PLAYER_STALE_MS, reserved } = {}) {
  const size = sizeOf(maxSize);
  const taken = new Set(reserved);
  if (players && typeof players === 'object') {
    for (const p of Object.values(players)) {
      if (isLive(p, now, staleMs) && Number.isInteger(p.seat)) taken.add(p.seat);
    }
  }
  for (let s = 0; s < size; s += 1) if (!taken.has(s)) return s;
  return -1;
}

/**
 * @param {Record<string, Record<string,RoomPlayer>|null>} rooms  roomId → players (chỉ các phòng đã đọc)
 * @param {{ maxSize:number, now:number, staleMs?:number, preferRoomIds?:string[] }} opt
 * @returns {{ roomId:string, seat:number }|null}
 */
export function pickRoom(rooms, opt = {}) {
  if (!rooms || typeof rooms !== 'object') return null;
  const seatOpt = { maxSize: opt.maxSize, now: opt.now, staleMs: opt.staleMs ?? PLAYER_STALE_MS };
  for (const id of opt.preferRoomIds || []) {
    if (!Object.prototype.hasOwnProperty.call(rooms, id)) continue;
    const seat = freeSeat(rooms[id], { ...seatOpt, reserved: opt.reservations?.get(id) });
    if (seat >= 0) return { roomId: id, seat };
  }
  let best = null;
  for (const [roomId, players] of Object.entries(rooms)) {
    const seat = freeSeat(players, { ...seatOpt, reserved: opt.reservations?.get(roomId) });
    if (seat < 0) continue;
    const count = liveCount(players, seatOpt);
    const num = roomNumber(roomId);
    if (!best || count > best.count || (count === best.count && num < best.num)) {
      best = { roomId, seat, count, num };
    }
  }
  return best ? { roomId: best.roomId, seat: best.seat } : null;
}
