// Bot giả lập người chơi cho ?debug&bots=N (docs/specs/T32.md mục 2). Logic thuần, tất định theo seed.
// `walkable` được truyền vào (từ world/terrain.js) để file này không phụ thuộc cứng vào địa hình.

export const MAX_BOTS = 7;
const MAX_CANDIDATES = 200;
const SEGMENT_STEP = 0.25; // m — kiểm walkable dày hơn 10 điểm khi đoạn dài
const BOT_COLORS = ['blue', 'red', 'green', 'gold', 'jade', 'plum', 'teal'];

/** PRNG tất định (mulberry32). @returns {() => number} trong [0,1) */
export function createRng(seed) {
  let a = (Math.floor(Number(seed) || 0) >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clampCount = (count) => {
  const n = Math.floor(Number(count));
  return Number.isFinite(n) ? Math.max(0, Math.min(MAX_BOTS, n)) : 0;
};

/** Đoạn thẳng a→b đi được: kiểm ≥ 10 điểm đều (gồm hai đầu). */
function segmentOk(a, b, walkable) {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(10, Math.ceil(len / SEGMENT_STEP));
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps;
    if (!walkable(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false;
  }
  return true;
}

/** Điểm walkable gần center nhất (quét vòng xoắn), center nếu đi được. */
function nearestWalkable(center, radius, walkable) {
  if (walkable(center.x, center.z)) return { x: center.x, z: center.z };
  for (let r = 0.25; r <= radius * 2; r += 0.25) {
    const n = Math.max(8, Math.ceil((Math.PI * 2 * r) / 0.25));
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const x = center.x + Math.cos(a) * r;
      const z = center.z + Math.sin(a) * r;
      if (walkable(x, z)) return { x, z };
    }
  }
  return { x: center.x, z: center.z };
}

const round3 = (v) => Math.round(v * 1000) / 1000;

/**
 * @param {number} count  kẹp 0..7
 * @param {{ seed?:number, center:{x:number, z:number}, radius?:number, walkable:(x,z)=>boolean }} opt
 * @returns {{ uid:string, name:string, color:string, waypoints:{x,z}[], speed:number }[]}
 */
export function createBots(count, opt = {}) {
  const n = clampCount(count);
  if (!n) return [];
  const center = opt.center || { x: 0, z: 0 };
  const radius = Number(opt.radius) > 0 ? Number(opt.radius) : 8;
  const walkable = typeof opt.walkable === 'function' ? opt.walkable : () => true;
  const rng = createRng(opt.seed ?? 1);
  const anchor = nearestWalkable(center, radius, walkable);
  const ok = (x, z) => walkable(x, z);

  const bots = [];
  for (let i = 0; i < n; i += 1) {
    const color = BOT_COLORS[Math.floor(rng() * BOT_COLORS.length) % BOT_COLORS.length];
    const speed = round3(1.2 + rng() * 0.8);
    const target = 4 + Math.floor(rng() * 3); // 4–6 mốc
    const wps = [];
    let tries = 0;
    while (wps.length < target && tries < MAX_CANDIDATES) {
      tries += 1;
      const ang = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * radius;
      const p = { x: round3(center.x + Math.cos(ang) * dist), z: round3(center.z + Math.sin(ang) * dist) };
      if (!ok(p.x, p.z)) continue;
      if (wps.length && !segmentOk(wps[wps.length - 1], p, ok)) continue;
      wps.push(p);
    }
    // Khép vòng: bỏ bớt mốc cuối cho tới khi đoạn cuối → đầu đi được.
    while (wps.length > 2 && !segmentOk(wps[wps.length - 1], wps[0], ok)) wps.pop();
    const loopOk = wps.length >= 2 && segmentOk(wps[wps.length - 1], wps[0], ok);
    bots.push({
      uid: `bot-${i + 1}`,
      name: `Lữ khách ${i + 1}`,
      color,
      waypoints: loopOk ? wps : [{ x: anchor.x, z: anchor.z }],
      speed,
    });
  }
  return bots;
}

/** Vị trí bot theo thời gian (đi vòng qua các mốc, lặp). @returns {{x, z, facing, aboard:false}} */
export function botPose(bot, tMs) {
  const wps = bot?.waypoints || [];
  if (!wps.length) return { x: 0, z: 0, facing: 0, aboard: false };
  if (wps.length < 2) return { x: wps[0].x, z: wps[0].z, facing: 0, aboard: false };
  let total = 0;
  for (let i = 0; i < wps.length; i += 1) {
    const a = wps[i];
    const b = wps[(i + 1) % wps.length];
    total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  if (total <= 0) return { x: wps[0].x, z: wps[0].z, facing: 0, aboard: false };
  let d = ((Math.max(0, Number(tMs) || 0) / 1000) * bot.speed) % total;
  for (let i = 0; i < wps.length; i += 1) {
    const a = wps[i];
    const b = wps[(i + 1) % wps.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (d <= len || i === wps.length - 1) {
      const k = len > 0 ? Math.min(1, d / len) : 0;
      return {
        x: a.x + (b.x - a.x) * k,
        z: a.z + (b.z - a.z) * k,
        facing: Math.atan2(b.x - a.x, b.z - a.z),
        aboard: false,
      };
    }
    d -= len;
  }
  return { x: wps[0].x, z: wps[0].z, facing: 0, aboard: false };
}

/** Đọc `bots` từ query: chỉ khi có `debug`. '?debug&bots=7' → 7; '?bots=7' → 0; '?debug&bots=99' → 7. */
export function parseBotsQuery(search) {
  let params;
  try {
    params = new URLSearchParams(typeof search === 'string' ? search : '');
  } catch {
    return 0;
  }
  if (!params.has('debug')) return 0;
  const raw = params.get('bots');
  if (raw === null || !/^-?\d+$/.test(raw.trim())) return 0;
  return clampCount(Number(raw));
}
