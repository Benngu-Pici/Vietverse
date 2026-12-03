// Minigame Đua Thuyền Hoa Đăng nhiều người (docs/specs/T26.md mục 1). Logic thuần — không import react/three/firebase.
// Dùng lại nguyên đường đua solo T12 (RACE_GATES: cổng 0 = vạch xuất phát, 10 cổng tính điểm; RACE_SECONDS = 45).
import { RACE_GATES, RACE_SECONDS, crossesRaceGate } from '../../game/content/boatRace.js';
import { DEFAULT_PLUGIN, MATCH_TYPES, rankScores, rosterOf } from './matchMachine.js';

export const RACE_MATCH_GATES = RACE_GATES.length - 1; // 10
export const MP_BOAT_SPEED = 2.8; // = tốc độ thuyền mặc định trong Voyage (không có Mái Chèo Nhanh)
export const RACE_MIN_GATE_MS = 1500; // rules: t ≥ s × 1500 (chống khai gian thô)
export const GRID_ROW_GAP = 1.6; // m
export const GRID_COL_GAP = 1.3; // m
export const GRID_BACK = 2.0; // hàng đầu cách vạch xuất phát 2 m
/**
 * Dịch lưới dọc theo vạch xuất phát (về phía bắc) — m. Ngay sau cổng 0 là bờ đảo Chợ Nổi (canRow = false),
 * nên lưới đặt trên phần kéo dài của vạch xuất phát, nơi mặt nước rộng (mọi ô và vòng 1 m quanh ô đều canRow).
 * Hàng vẫn song song vạch xuất phát và cùng hướng gate0 → gate1 như spec. Xem HANDOFF T26.
 */
export const GRID_LINE_SHIFT = 15;

const RACE_MS = RACE_SECONDS * 1000;
const G0 = RACE_GATES[0];
const G1 = RACE_GATES[1];
const DIR_LEN = Math.hypot(G1.x - G0.x, G1.z - G0.z) || 1;
const FX = (G1.x - G0.x) / DIR_LEN; // hướng gate0 → gate1
const FZ = (G1.z - G0.z) / DIR_LEN;
const GRID_FACING = Math.atan2(FX, FZ);
// Gốc lưới: trên đường thẳng vạch xuất phát (vuông góc FX,FZ qua cổng 0), lệch GRID_LINE_SHIFT m về phía bắc.
const ORIGIN_X = G0.x + FZ * GRID_LINE_SHIFT;
const ORIGIN_Z = G0.z - FX * GRID_LINE_SHIFT;

/**
 * Ô xuất phát theo thứ tự trong roster (sắp theo j). 2 hàng × 4 cột phía sau vạch xuất phát, quay về cổng 1.
 * @param {number} index 0..7 @returns {{x:number, z:number, facing:number, row:number}}
 */
export function gridSlot(index) {
  const i = Math.max(0, Math.min(7, Math.floor(Number(index) || 0)));
  const row = Math.floor(i / 4);
  const col = i % 4;
  const lateral = (col - 1.5) * GRID_COL_GAP;
  const back = GRID_BACK + row * GRID_ROW_GAP;
  return {
    x: ORIGIN_X - FX * back + FZ * lateral,
    z: ORIGIN_Z - FZ * back - FX * lateral,
    facing: GRID_FACING,
    row,
  };
}

/** Bù xuất phát cho hàng sau: row * round(GRID_ROW_GAP / MP_BOAT_SPEED * 1000) ms (≈ 571 ms/hàng). */
export function slotHandicapMs(row) {
  const r = Math.max(0, Math.floor(Number(row) || 0));
  return r * Math.round((GRID_ROW_GAP / MP_BOAT_SPEED) * 1000);
}

/** @returns {{ next:number, gates:number, t:number, done:boolean }} */
export function createRaceTrack() {
  return { next: 1, gates: 0, t: 0, done: false };
}

/**
 * Cập nhật theo đoạn di chuyển trong một khung hình (sửa `track` tại chỗ, không cấp phát).
 * Chỉ cổng kế tiếp được tính (sai thứ tự không tính); số cổng chỉ tăng.
 * @returns {boolean} true nếu vừa qua cổng mới.
 */
export function advanceRace(track, fromX, fromZ, toX, toZ, elapsedMs, handicapMs) {
  if (!track || track.done) return false;
  if (!(elapsedMs <= RACE_MS)) return false;
  const gate = RACE_GATES[track.next];
  if (!gate || !crossesRaceGate(gate, fromX, fromZ, toX, toZ)) return false;
  track.gates += 1;
  track.next += 1;
  track.t = Math.max(0, Math.round(elapsedMs - (Number(handicapMs) || 0)));
  if (track.gates >= RACE_MATCH_GATES) track.done = true;
  return true;
}

/** @returns {{ score:number, time:number, done:boolean }} */
export function raceScore(track) {
  const gates = track ? track.gates : 0;
  return { score: gates, time: gates > 0 ? track.t : RACE_MS, done: Boolean(track && track.done) };
}

/** Tốc độ thuyền hiệu lực: trong trận luôn MP_BOAT_SPEED (bỏ Mái Chèo Nhanh của Sạp); ngoài trận giữ hành vi cũ. */
export function effectiveBoatSpeed(p) {
  if (!p || p.inMatch) return MP_BOAT_SPEED;
  return p.ownsFastOar && Number(p.fastOarSpeed) > 0 ? Number(p.fastOarSpeed) : MP_BOAT_SPEED;
}

/** Khóa di chuyển khi đang đếm ngược. */
export function raceInputLocked(stage) {
  return stage === 'countdown';
}

/** Thứ hạng tạm thời cho HUD: rankScores (T25) trên m.scores + roster. */
export function liveStandings(m) {
  if (!m) return [];
  return rankScores(m.scores || {}, rosterOf(m), MATCH_TYPES.race.durationMs);
}

/** '?debug&mprace' → true (chỉ khi có debug). */
export function parseMpRaceQuery(search) {
  try {
    const params = new URLSearchParams(String(search ?? ''));
    return params.has('debug') && params.has('mprace');
  } catch {
    return false;
  }
}

/** Plugin T25 cho loại race: điểm tự khai ở nhánh scores (giống DEFAULT_PLUGIN), kết thúc sớm khi mọi người sống đã về đích. */
export const RACE_PLUGIN = DEFAULT_PLUGIN;
