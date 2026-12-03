// Bộ đệm nội suy/ngoại suy tư thế người chơi khác (docs/specs/T22.md mục 3). Logic thuần.
// sample() tái sử dụng một object đầu ra để không cấp phát mỗi khung hình.
import { INTERP_DELAY_MS, INTERP_MAX_EXTRAP_MS, INTERP_SNAP_DIST } from '../config.js';
import { normalizeAngle } from './positionCodec.js';

const MOVING_SPEED = 0.2; // m/s

/** Góc nội suy theo đường ngắn nhất. */
export function lerpAngle(a, b, t) {
  const d = normalizeAngle(b - a);
  return normalizeAngle(a + d * t);
}

/**
 * @param {{ delayMs?:number, maxExtrapMs?:number, snapDist?:number, maxSamples?:number }} [opt]
 * @returns {InterpBuffer}
 */
export function createInterpBuffer(opt = {}) {
  const delayMs = opt.delayMs ?? INTERP_DELAY_MS;
  const maxExtrapMs = opt.maxExtrapMs ?? INTERP_MAX_EXTRAP_MS;
  const snapDist = opt.snapDist ?? INTERP_SNAP_DIST;
  const snap2 = snapDist * snapDist;
  const maxSamples = Math.max(2, opt.maxSamples ?? 8);

  // Vòng đệm cố định, mẫu là object tái sử dụng.
  const ring = Array.from({ length: maxSamples }, () => ({ t: 0, x: 0, z: 0, f: 0, a: 0 }));
  let head = 0; // chỉ số mẫu cũ nhất
  let count = 0;
  const out = { x: 0, z: 0, f: 0, a: 0, moving: false };

  const at = (i) => ring[(head + i) % maxSamples];

  const write = (s, moving) => {
    out.x = s.x;
    out.z = s.z;
    out.f = s.f;
    out.a = s.a;
    out.moving = moving;
    return out;
  };

  return {
    push(s) {
      if (!s || !Number.isFinite(s.t)) return;
      if (count && s.t <= at(count - 1).t) return; // trễ hoặc trùng
      let slot;
      if (count < maxSamples) {
        slot = ring[(head + count) % maxSamples];
        count += 1;
      } else {
        slot = ring[head];
        head = (head + 1) % maxSamples;
      }
      slot.t = s.t;
      slot.x = Number(s.x) || 0;
      slot.z = Number(s.z) || 0;
      slot.f = Number(s.f) || 0;
      slot.a = s.a ? 1 : 0;
    },

    sample(now) {
      if (!count) return null;
      const renderT = now - delayMs;
      const first = at(0);
      if (renderT <= first.t) return write(first, false);
      const last = at(count - 1);

      if (renderT < last.t) {
        for (let i = 0; i < count - 1; i += 1) {
          const p = at(i);
          const q = at(i + 1);
          if (renderT >= p.t && renderT < q.t) {
            const dx = q.x - p.x;
            const dz = q.z - p.z;
            const d2 = dx * dx + dz * dz;
            if (d2 > snap2) return write(p, false);
            const span = q.t - p.t;
            const k = (renderT - p.t) / span;
            out.x = p.x + dx * k;
            out.z = p.z + dz * k;
            out.f = lerpAngle(p.f, q.f, k);
            out.a = p.a;
            out.moving = (Math.sqrt(d2) / span) * 1000 > MOVING_SPEED;
            return out;
          }
        }
        return write(last, false);
      }

      // Sau mẫu cuối → ngoại suy tối đa maxExtrapMs
      if (count < 2) return write(last, false);
      const prev = at(count - 2);
      const span = last.t - prev.t;
      const dx = last.x - prev.x;
      const dz = last.z - prev.z;
      const d2 = dx * dx + dz * dz;
      if (span <= 0 || d2 > snap2) return write(last, false);
      const over = renderT - last.t;
      const ext = Math.min(over, maxExtrapMs);
      const vx = dx / span;
      const vz = dz / span;
      out.x = last.x + vx * ext;
      out.z = last.z + vz * ext;
      out.f = last.f;
      out.a = last.a;
      out.moving = Math.sqrt(vx * vx + vz * vz) * 1000 > MOVING_SPEED && over <= maxExtrapMs;
      return out;
    },

    reset() {
      head = 0;
      count = 0;
    },
  };
}
