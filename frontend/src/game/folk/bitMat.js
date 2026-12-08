// Bịt Mắt Bắt Dê — các bạn làm dê chạy quanh sân, phát tiếng riêng; người bịt mắt lần theo tiếng để chộp. Logic thuần.
import { keepInCircle, wrapAngle } from './rng.js';

export const BM_ARENA = 7.5;
export const BM_SECONDS = 60;
export const BM_WIN_CORRECT = 2;
export const SEEKER_SPEED = 2.6;
export const GOAT_SPEED = 1.7;
export const GOAT_FLEE_SPEED = 2.35;
const FLEE_R = 2.3;
const CATCH_R = 1.15;
const CATCH_ARC = (75 * Math.PI) / 180; // nửa góc phía trước có thể chộp
const CALL_MIN = 2.2;
const CALL_MAX = 4.2;
const STUN_S = 2.5; // bạn vừa được thả ra chạy xa, chưa bắt lại ngay

/** Bốn bạn làm dê: tên, tiếng đặc trưng (để đoán) và màu áo. */
export const GOATS = Object.freeze([
  Object.freeze({ id: 'ti', name: 'Tí', sound: 'lucLac', soundLabel: 'lục lạc leng keng', color: '#9c7a3c' }),
  Object.freeze({ id: 'teo', name: 'Tèo', sound: 'voTay', soundLabel: 'vỗ tay bộp bộp', color: '#235c47' }),
  Object.freeze({ id: 'bong', name: 'Bống', sound: 'huytSao', soundLabel: 'huýt sáo véo von', color: '#b5646b' }),
  Object.freeze({ id: 'mit', name: 'Mít', sound: 'beBe', soundLabel: 'kêu "be be"', color: '#2e4a62' }),
]);

export function createGoats(rng = Math.random) {
  return GOATS.map((g, i) => {
    const a = (i / GOATS.length) * Math.PI * 2 + 0.4;
    return {
      ...g,
      x: Math.sin(a) * 4.6,
      z: Math.cos(a) * 4.6,
      heading: rng() * Math.PI * 2,
      wanderT: rng() * 2,
      callIn: 0.6 + rng() * 2.4 + i * 0.5,
      stun: 0,
      caught: false,
    };
  });
}

export const createSeeker = () => ({ x: 0, z: 0, facing: 0 });

/**
 * Một bước mô phỏng dê. Trả về danh sách dê vừa phát tiếng (để phát âm & vẽ sóng âm). (đổi tại chỗ)
 * @returns {Array<object>}
 */
export function stepGoats(goats, seeker, dt, rng = Math.random) {
  const calls = [];
  for (const g of goats) {
    if (g.caught) continue;
    if (g.stun > 0) g.stun = Math.max(0, g.stun - dt);
    const dx = g.x - seeker.x;
    const dz = g.z - seeker.z;
    const d = Math.hypot(dx, dz);
    let speed = GOAT_SPEED;
    if (d < FLEE_R || g.stun > 0) {
      // Chạy tránh người bắt, lệch một chút để không dồn thẳng vào mép sân.
      const away = Math.atan2(dx, dz) + (rng() - 0.5) * 0.8;
      g.heading = away;
      speed = GOAT_FLEE_SPEED;
    } else {
      g.wanderT -= dt;
      if (g.wanderT <= 0) {
        g.wanderT = 1 + rng() * 2;
        g.heading += (rng() - 0.5) * 2.2;
      }
    }
    g.x += Math.sin(g.heading) * speed * dt;
    g.z += Math.cos(g.heading) * speed * dt;
    // Gần mép sân thì quay vào trong.
    const r = Math.hypot(g.x, g.z);
    if (r > BM_ARENA - 0.6) {
      g.heading = Math.atan2(-g.x, -g.z) + (rng() - 0.5) * 1.2;
      const p = keepInCircle(g.x, g.z, BM_ARENA - 0.5);
      g.x = p.x;
      g.z = p.z;
    }
    g.callIn -= dt;
    if (g.callIn <= 0) {
      g.callIn = CALL_MIN + rng() * (CALL_MAX - CALL_MIN);
      calls.push(g);
    }
  }
  // Các bạn không đứng chồng lên nhau.
  for (let i = 0; i < goats.length; i += 1) {
    for (let j = i + 1; j < goats.length; j += 1) {
      const a = goats[i];
      const b = goats[j];
      if (a.caught || b.caught) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 0 && d < 0.7) {
        const push = (0.7 - d) / 2;
        a.x -= (dx / d) * push;
        a.z -= (dz / d) * push;
        b.x += (dx / d) * push;
        b.z += (dz / d) * push;
      }
    }
  }
  return calls;
}

/** Di chuyển người bịt mắt theo (mx, mz) ≤ 1. (đổi tại chỗ) */
export function moveSeeker(seeker, mx, mz, dt, speed = SEEKER_SPEED) {
  const len = Math.hypot(mx, mz);
  if (len > 0.05) {
    const k = len > 1 ? 1 / len : 1;
    seeker.x += mx * k * speed * dt;
    seeker.z += mz * k * speed * dt;
    seeker.facing = Math.atan2(mx, mz);
  }
  const p = keepInCircle(seeker.x, seeker.z, BM_ARENA - 0.35);
  seeker.x = p.x;
  seeker.z = p.z;
  return seeker;
}

/** Chộp: bạn gần nhất trong tầm tay phía trước (hoặc sát bên), chưa bị bắt và không đang được thả. */
export function tryCatch(seeker, goats) {
  let best = null;
  let bestD = Infinity;
  for (const g of goats) {
    if (g.caught || g.stun > 0) continue;
    const dx = g.x - seeker.x;
    const dz = g.z - seeker.z;
    const d = Math.hypot(dx, dz);
    if (d > CATCH_R) continue;
    const ang = Math.abs(wrapAngle(Math.atan2(dx, dz) - seeker.facing));
    if (d > 0.55 && ang > CATCH_ARC) continue;
    if (d < bestD) {
      best = g;
      bestD = d;
    }
  }
  return best;
}

/** Ba lựa chọn tên (có tên đúng), thứ tự xáo theo rng. */
export function guessOptions(goat, rng = Math.random) {
  const others = GOATS.filter((g) => g.id !== goat.id);
  const pick = [...others].sort(() => rng() - 0.5).slice(0, 2);
  const opts = [GOATS.find((g) => g.id === goat.id), ...pick];
  for (let i = opts.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return opts.map((g) => ({ id: g.id, name: g.name }));
}

/** Thả bạn vừa bị bắt ra lại sân (đoán sai hoặc đúng đều chơi tiếp), cách xa người bắt. (đổi tại chỗ) */
export function releaseGoat(goat, seeker) {
  const a = Math.atan2(seeker.x, seeker.z) + Math.PI;
  goat.x = Math.sin(a) * (BM_ARENA - 1.5);
  goat.z = Math.cos(a) * (BM_ARENA - 1.5);
  goat.heading = a;
  goat.stun = STUN_S;
  goat.caught = false;
  return goat;
}
