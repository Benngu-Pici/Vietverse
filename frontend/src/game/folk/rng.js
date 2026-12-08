// Bộ sinh số ngẫu nhiên có hạt giống (mulberry32) cho các trò dân gian: chạy lại được trong test headless.
export function createRng(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Góc về [-π, π). */
export function wrapAngle(a) {
  const TAU = Math.PI * 2;
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
}

/** Giữ điểm (x, z) trong hình tròn bán kính r quanh gốc; trả về đối tượng mới. */
export function keepInCircle(x, z, r) {
  const d = Math.hypot(x, z);
  if (d <= r || d === 0) return { x, z };
  const k = r / d;
  return { x: x * k, z: z * k };
}
