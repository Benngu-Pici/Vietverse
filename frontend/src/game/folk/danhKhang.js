// Đánh Khăng — vật lý & tính điểm thuần (đơn vị mét, giây "trong game"; cảnh 3D có thể chạy chậm hơn).

export const KHANG_G = 6; // trọng lực cách điệu cho dễ canh nhịp
export const KHANG_START_Y = 0.05;
export const STRIKE_ZONE = Object.freeze({ min: 0.55, max: 1.15, ideal: 0.85 });
export const GAY_LEN = 0.7; // chiều dài gậy dùng để đo quãng bay (m)
export const KHANG_TURNS = 3;
export const NEEDLE_PERIOD = 1.6; // s cho một vòng kim lực lên-xuống

/** Kim lực dạng sóng tam giác 0→1→0. */
export function needleAt(t, period = NEEDLE_PERIOD) {
  const u = ((t % period) + period) % period / period;
  return u < 0.5 ? u * 2 : 2 - u * 2;
}

/** Hất khăng với lực p ∈ [0,1]. */
export function flick(p) {
  const power = Math.max(0, Math.min(1, Number(p) || 0));
  const v0 = 2.6 + 2.6 * power;
  const peak = KHANG_START_Y + (v0 * v0) / (2 * KHANG_G);
  // thời điểm chạm đất: 0.05 + v0 t − G t²/2 = 0
  const airTime = (v0 + Math.sqrt(v0 * v0 + 2 * KHANG_G * KHANG_START_Y)) / KHANG_G;
  return { power, v0, peak, airTime };
}

export function heightAt(f, t) {
  if (t <= 0) return KHANG_START_Y;
  if (t >= f.airTime) return 0;
  return Math.max(0, KHANG_START_Y + f.v0 * t - 0.5 * KHANG_G * t * t);
}

/**
 * Chất lượng cú đánh khi bấm ở thời điểm t sau khi hất.
 * @returns {{ q:number, label:string, height:number }}
 */
export function strikeQuality(f, t) {
  if (t < 0 || t >= f.airTime) return { q: 0, label: 'Khăng rơi mất rồi!', height: 0 };
  const y = heightAt(f, t);
  const falling = t > f.v0 / KHANG_G;
  if (y > STRIKE_ZONE.max) return { q: 0, label: 'Vung gậy quá sớm, trượt!', height: y };
  if (y < STRIKE_ZONE.min) return { q: 0.3, label: 'Chạm khẽ', height: y };
  const off = Math.abs(y - STRIKE_ZONE.ideal) / (STRIKE_ZONE.max - STRIKE_ZONE.ideal);
  let q = 1 - 0.5 * Math.min(1, off);
  if (falling) q = Math.min(1, q + 0.08);
  const label = q >= 0.92 ? 'Tuyệt đỉnh!' : q >= 0.75 ? 'Đẹp lắm!' : 'Trúng rồi';
  return { q, label, height: y };
}

/** Quãng bay & điểm (số lần dài gậy). `jitter` ∈ [-1,1] tạo chút gió. */
export function shotDistance(power, q, jitter = 0) {
  if (q <= 0) return { distance: 0, points: 0 };
  const base = q * (9 + 9 * Math.max(0, Math.min(1, power)));
  const distance = Math.max(0.5, base + Math.max(-1, Math.min(1, jitter)) * 1.2 * q);
  return { distance: Math.round(distance * 10) / 10, points: Math.round(distance / GAY_LEN) };
}

/** Một lượt của dân làng (AI) có hạt giống. */
export function aiShot(rng = Math.random) {
  const power = 0.45 + rng() * 0.5;
  const f = flick(power);
  const r = rng();
  // phần lớn trúng vùng, thỉnh thoảng trượt
  let q;
  if (r < 0.12) q = 0;
  else if (r < 0.25) q = 0.3;
  else q = 0.6 + rng() * 0.38;
  const shot = shotDistance(f.power, q, rng() * 2 - 1);
  return { power: f.power, q, ...shot };
}

/** Thời điểm (s) khăng rơi qua độ cao lý tưởng — dùng để vẽ vùng sáng và cho test. */
export function idealStrikeTime(f) {
  const a = 0.5 * KHANG_G;
  const b = -f.v0;
  const c = STRIKE_ZONE.ideal - KHANG_START_Y;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  return (-b + Math.sqrt(disc)) / (2 * a); // nghiệm lớn = lúc rơi xuống
}
