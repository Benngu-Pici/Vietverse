// Mã hóa tư thế người chơi và bộ quyết định gửi 4 Hz (docs/specs/T22.md mục 3). Logic thuần.
import { POSE_KEEPALIVE_MS, POSE_MIN_MOVE, POSE_MIN_TURN, WORLD_LIMIT } from '../config.js';

const TAU = Math.PI * 2;

/** Chuẩn hóa góc về [-π, π). */
export function normalizeAngle(a) {
  const v = Number(a) || 0;
  let r = (v + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
}

const round2 = (v) => Math.round(v * 100) / 100 + 0; // + 0 bỏ -0
const clampWorld = (v) => Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, Number(v) || 0));

/**
 * @param {{x:number, z:number, facing:number, aboard:boolean}} pose @param {number} seq
 * @returns {{x:number, z:number, f:number, a:0|1, s:number}}
 */
export function encodePose(pose, seq) {
  return {
    x: round2(clampWorld(pose?.x)),
    z: round2(clampWorld(pose?.z)),
    f: round2(normalizeAngle(pose?.facing)),
    a: pose?.aboard ? 1 : 0,
    s: Math.max(0, Math.floor(Number(seq) || 0)),
  };
}

/** @returns {{x:number, z:number, facing:number, aboard:boolean, seq:number, at:number}} */
export function decodePose(p) {
  return {
    x: Number(p?.x) || 0,
    z: Number(p?.z) || 0,
    facing: Number(p?.f) || 0,
    aboard: p?.a === 1 || p?.a === true,
    seq: Number(p?.s) || 0,
    at: Number(p?.at) || 0,
  };
}

/**
 * Bộ quyết định gửi. Không cấp phát khi gọi shouldSend/markSent.
 * @param {{ hz:number }} cfg
 * @returns {{ shouldSend(pose, now:number): boolean, markSent(pose, now:number): void }}
 */
export function createPoseSender(cfg = {}) {
  const hz = Number(cfg.hz) > 0 ? Number(cfg.hz) : 4;
  const minGap = 1000 / hz;
  let sent = false;
  let lastAt = 0;
  let lx = 0;
  let lz = 0;
  let lf = 0;
  let la = false;

  return {
    shouldSend(pose, now) {
      if (!sent) return true;
      const dt = now - lastAt;
      if (dt >= POSE_KEEPALIVE_MS) return true;
      if (dt < minGap) return false;
      const dx = (Number(pose.x) || 0) - lx;
      const dz = (Number(pose.z) || 0) - lz;
      if (dx * dx + dz * dz > POSE_MIN_MOVE * POSE_MIN_MOVE) return true;
      if (Math.abs(normalizeAngle((Number(pose.facing) || 0) - lf)) > POSE_MIN_TURN) return true;
      return Boolean(pose.aboard) !== la;
    },
    markSent(pose, now) {
      sent = true;
      lastAt = now;
      lx = Number(pose.x) || 0;
      lz = Number(pose.z) || 0;
      lf = Number(pose.facing) || 0;
      la = Boolean(pose.aboard);
    },
  };
}
