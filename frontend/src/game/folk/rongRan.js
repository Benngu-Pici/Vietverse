// Rồng Rắn Lên Mây — mô phỏng đoàn rồng rắn & người đầu chặn thầy thuốc. Logic thuần.
import { keepInCircle } from './rng.js';

export const RR_ARENA = 8;
export const RR_COUNT = 7; // 0 = đầu … 6 = đuôi
export const RR_SPACING = 0.74;
export const RR_SECONDS = 45;
export const DOCTOR_SPEED = 4.0;
export const HEAD_SPEED = 2.85;
const BODY_R = 0.5; // thầy thuốc không được chạm thân
const HEAD_BLOCK_R = 0.78; // người đầu dang tay
const CATCH_R = 0.62;

/**
 * Lời đối đáp (đồng dao truyền miệng). `who`: 'ran' = cả đoàn, 'thay' = thầy thuốc (người chơi chọn câu đáp).
 * `options` có một câu đúng thứ tự trò chơi; chọn sai chỉ khiến cả đoàn cười rồi hỏi lại.
 */
export const RR_DIALOGUE = Object.freeze([
  { who: 'ran', text: 'Rồng rắn lên mây, có cây lúc lắc, có nhà điểm binh. Hỏi thăm thầy thuốc có nhà hay không?' },
  { who: 'thay', options: ['Thầy thuốc đi chơi!', 'Có, vào đây!'], answer: 0 },
  { who: 'ran', text: 'Rồng rắn lên mây, có cây lúc lắc, có nhà điểm binh. Hỏi thăm thầy thuốc có nhà hay không?' },
  { who: 'thay', options: ['Thầy thuốc đi chợ!', 'Thầy thuốc ngủ rồi!'], answer: 0 },
  { who: 'ran', text: 'Hỏi thăm thầy thuốc có nhà hay không?' },
  { who: 'thay', options: ['Có! Rồng rắn đi đâu?', 'Không có ai!'], answer: 0 },
  { who: 'ran', text: 'Rồng rắn đi lấy thuốc để chữa bệnh cho con.' },
  { who: 'thay', options: ['Con lên mấy?', 'Thuốc hết rồi!'], answer: 0 },
  { who: 'ran', text: 'Con lên mười.' },
  { who: 'thay', options: ['Xin khúc đầu!', 'Xin khúc đuôi trước!'], answer: 0 },
  { who: 'ran', text: 'Những xương cùng xẩu!' },
  { who: 'thay', options: ['Xin khúc giữa!', 'Thôi về nhà!'], answer: 0 },
  { who: 'ran', text: 'Những máu cùng me!' },
  { who: 'thay', options: ['Xin khúc đuôi!', 'Xin khúc đầu lần nữa!'], answer: 0 },
  { who: 'ran', text: 'Tha hồ mà đuổi!' },
]);

/** Đoàn xếp thẳng hàng, đầu quay về phía thầy thuốc ở (0, -5). */
export function createChain() {
  const nodes = [];
  for (let i = 0; i < RR_COUNT; i += 1) nodes.push({ x: 0, z: -1.5 + i * RR_SPACING });
  return nodes;
}

export const createDoctor = () => ({ x: 0, z: -5.2 });

/** Đầu rồng chọn điểm đến: lao ra trước mặt thầy thuốc; khi đuôi bị đe dọa thì chạy nhanh hơn một chút. */
export function headPlan(chain, doctor) {
  const tail = chain[chain.length - 1];
  const threat = Math.hypot(doctor.x - tail.x, doctor.z - tail.z);
  const head = chain[0];
  const dx = doctor.x - head.x;
  const dz = doctor.z - head.z;
  const d = Math.hypot(dx, dz) || 1;
  // Đứng cách thầy thuốc một sải tay, không lao vào người.
  const stop = 0.95;
  const reach = Math.max(0, d - stop);
  return {
    x: head.x + (dx / d) * reach,
    z: head.z + (dz / d) * reach,
    speed: HEAD_SPEED * (threat < 2.4 ? 1.16 : 1),
  };
}

/** Một bước: đầu tiến về `target`, các khúc sau bám theo khúc trước với khoảng cách cố định. (đổi tại chỗ) */
export function stepChain(chain, target, dt) {
  const head = chain[0];
  const dx = target.x - head.x;
  const dz = target.z - head.z;
  const d = Math.hypot(dx, dz);
  const move = Math.min(d, (target.speed ?? HEAD_SPEED) * dt);
  if (d > 1e-6) {
    head.x += (dx / d) * move;
    head.z += (dz / d) * move;
  }
  const hp = keepInCircle(head.x, head.z, RR_ARENA - 0.4);
  head.x = hp.x;
  head.z = hp.z;
  for (let i = 1; i < chain.length; i += 1) {
    const prev = chain[i - 1];
    const cur = chain[i];
    const ex = cur.x - prev.x;
    const ez = cur.z - prev.z;
    const e = Math.hypot(ex, ez);
    if (e > RR_SPACING) {
      cur.x = prev.x + (ex / e) * RR_SPACING;
      cur.z = prev.z + (ez / e) * RR_SPACING;
    }
    const p = keepInCircle(cur.x, cur.z, RR_ARENA - 0.3);
    cur.x = p.x;
    cur.z = p.z;
  }
  return chain;
}

/**
 * Di chuyển thầy thuốc theo vector (mx, mz) đã chuẩn hóa ≤ 1, đẩy ra khỏi thân rồng (trừ đuôi). (đổi tại chỗ)
 * @returns {{ blocked:boolean }}
 */
export function moveDoctor(doctor, mx, mz, dt, chain, speed = DOCTOR_SPEED) {
  const len = Math.hypot(mx, mz);
  const k = len > 1 ? 1 / len : 1;
  doctor.x += mx * k * speed * dt;
  doctor.z += mz * k * speed * dt;
  let blocked = false;
  for (let i = 0; i < chain.length - 1; i += 1) {
    const n = chain[i];
    const r = i === 0 ? HEAD_BLOCK_R : BODY_R;
    const dx = doctor.x - n.x;
    const dz = doctor.z - n.z;
    const d = Math.hypot(dx, dz);
    if (d < r) {
      blocked = true;
      if (d < 1e-6) {
        doctor.z += r;
      } else {
        doctor.x = n.x + (dx / d) * r;
        doctor.z = n.z + (dz / d) * r;
      }
    }
  }
  const p = keepInCircle(doctor.x, doctor.z, RR_ARENA - 0.3);
  doctor.x = p.x;
  doctor.z = p.z;
  return { blocked };
}

export function tailCaught(chain, doctor) {
  const tail = chain[chain.length - 1];
  return Math.hypot(doctor.x - tail.x, doctor.z - tail.z) <= CATCH_R;
}

/** Hướng nhìn (rad, quanh trục Y, 0 = +Z) của từng khúc: nhìn về khúc trước. */
export function chainFacing(chain, i) {
  const a = chain[Math.max(0, i - 1)];
  const b = chain[i];
  if (i === 0) {
    const c = chain[1];
    return Math.atan2(b.x - c.x, b.z - c.z);
  }
  return Math.atan2(a.x - b.x, a.z - b.z);
}
