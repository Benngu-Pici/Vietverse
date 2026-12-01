import { storySites } from './storySites.js';
export const HALF_LENGTH = 27;
export const HALF_WIDTH = 1.4;
export const BRIDGE_END = 6;
export const SPAWN = { x: 0, z: 1.8 };
export const CAMERA_ANGLE = (35 * Math.PI) / 180;

// The bank mesh, water shader, and navigation surface share the same shoreline math.
export function edgeAnalytic(x, side) {
  return 0.9 * Math.sin(x * 0.17) + side * (3.5 + 0.48 * Math.sin(x * 0.34 + side));
}

export function edge(x, side) {
  const left = Math.floor(x);
  return edgeAnalytic(left, side) + (edgeAnalytic(left + 1, side) - edgeAnalytic(left, side)) * (x - left);
}

export const bankRings = [
  [-1.5, -0.45],
  [0, 0.06],
  [1.3, 0.36],
  [2.6, 0.65],
  [3.5, 0.72],
  [7, 0.72],
  [13, 0.72],
  [24, 0.72],
  [46, 0.72],
];

function bankHeight(x, z) {
  const side = z - edge(x, -1) > edge(x, 1) - z ? 1 : -1;
  const inland = side * (z - edge(x, side));
  for (let i = 1; i < bankRings.length; i++) {
    const [end, h] = bankRings[i];
    const [start, low] = bankRings[i - 1];
    if (inland <= end) return low + (h - low) * Math.max(0, (inland - start) / (end - start));
  }
  return 0.72;
}

export function deckHeight(z) {
  const approach = Math.max(0, (Math.abs(z) - 3.8) / (BRIDGE_END - 3.8));
  return 0.99 + (bankHeight(0, Math.sign(z) * BRIDGE_END) - 0.99) * approach;
}

export function surface(x, z) {
  return Math.abs(x) <= HALF_WIDTH && Math.abs(z) <= BRIDGE_END ? deckHeight(z) : bankHeight(x, z);
}

// Analytical water wave height shared by water shader, floating sampan boat, and lanterns.
export function waveHeight(x, z, t) {
  return (
    0.032 * Math.sin(x * 0.85 + t * 1.45) * Math.cos(z * 0.65 - t * 0.95) +
    0.018 * Math.sin(x * 1.9 - z * 1.35 + t * 2.1)
  );
}

export function waterInset(x, z) {
  return Math.min(z - edge(x, -1), edge(x, 1) - z);
}

export function isWading(x, z) {
  return !isOnBridge(x, z) && waterInset(x, z) > 0.15;
}

export function isOnBridge(x, z) {
  return Math.abs(x) <= HALF_WIDTH + 0.05 && Math.abs(z) <= BRIDGE_END - 0.1;
}

export const cabins = [
  { x: -5, z: -9, w: 4.3, d: 3.3 },
  { x: 11, z: 11, w: 4, d: 3.1 },
  { x: -16, z: -13, w: 3.8, d: 3 },
];

export const trees = [
  [-8, 7],
  [-11, 10],
  [6, -8],
  [8, -11],
  [-11, -6],
  [14, 6],
  [-16, 8],
  [16, -6],
  [3, 14],
  [-6, -14],
];

// Bridge piling coordinates used for both 3D posts and animated water foam rings.
export const bridgePosts = [];
for (const x of [-1.34, 1.34]) {
  for (let i = 0; i < 7; i++) {
    const z = -5.7 + i * 1.9;
    if (z > edgeAnalytic(x, -1) - 0.4 && z < edgeAnalytic(x, 1) + 0.4) {
      bridgePosts.push([x, z]);
    }
  }
}

const radius = 0.23;

export const MOORING = { x: 3.4, z: -1.7 };
export const SKIFF_START = { x: 5.1, z: edge(5.1, -1) + 1.12 };
export const riverRocks = [
  { x: -4.3, z: edge(-4.3, 1) - 0.65, r: 0.36 },
  { x: 11.5, z: edge(11.5, 1) - 0.9, r: 0.48 },
  { x: 17.2, z: edge(17.2, -1) + 0.8, r: 0.32 },
];

// The low bridge has no headroom for the sampan. Sample a conservative hull
// envelope so it can turn freely without clipping a bank, piling or boulder.
export function canRow(x, z) {
  if (x < HALF_WIDTH + 1.5 || x > HALF_LENGTH - 1.45) return false;
  for (const dx of [-1.35, 0, 1.35]) {
    if (waterInset(x + dx, z) < 0.79) return false;
  }
  if (Math.hypot(x - MOORING.x, z - MOORING.z) < 1.55) return false;
  return riverRocks.every(rock => Math.hypot(x - rock.x, z - rock.z) > rock.r + 1.45);
}

export function landingFor(x, z) {
  const side = z - edge(x, -1) < edge(x, 1) - z ? -1 : 1;
  const landingZ = edge(x, side) + 0.24 * side;
  if (Math.abs(landingZ - z) > 2.05 || !walkable(x, landingZ)) return null;
  return { x, z: landingZ };
}

export function walkable(x, z) {
  if (Math.abs(x) > HALF_LENGTH || Math.abs(z) > 18) return false;
  const bridge = Math.abs(x) <= HALF_WIDTH - radius && Math.abs(z) <= BRIDGE_END + 0.15;
  const bank = waterInset(x, z) <= 0.82;
  if (!bridge && !bank) return false;
  if (Math.abs(z) < BRIDGE_END - 0.22 && Math.abs(x) > HALF_WIDTH - radius && Math.abs(x) < HALF_WIDTH + radius) {
    return false;
  }
  return (
    !riverRocks.some(rock => Math.hypot(x - rock.x, z - rock.z) < rock.r + radius) &&
    !storySites.some(site => Math.abs(x-site.x)<1.18+radius && Math.abs(z-site.z)<.53+radius) &&
    !cabins.some((c) => Math.abs(x - c.x) < c.w / 2 + radius && Math.abs(z - c.z) < c.d / 2 + radius) &&
    !trees.some(([tx, tz]) => (x - tx) ** 2 + (z - tz) ** 2 < 0.56 ** 2)
  );
}

function clearLine(a, b, navigable) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.16);
  for (let i = 1; i <= n; i++) {
    if (!navigable(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  }
  return true;
}

// Search only on a click. Keyboard and joystick use continuous collision instead.
export function routeTo(start, end, navigable = walkable) {
  if (!navigable(end.x, end.z)) return [];
  if (clearLine(start, end, navigable)) return [end];
  const step = 0.55;
  const key = (x, z) => x + ',' + z;
  const root = { x: Math.round(start.x / step), z: Math.round(start.z / step), parent: null, g: 0, f: 0 };
  const pending = [root];
  const best = new Map();
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  while (pending.length) {
    pending.sort((a, b) => b.f - a.f);
    const node = pending.pop();
    const pos = { x: node.x * step, z: node.z * step };
    if (node.g > (best.get(key(node.x, node.z)) ?? 0)) continue;
    if (Math.hypot(pos.x - end.x, pos.z - end.z) < 1 && clearLine(pos, end, navigable)) {
      const path = [end];
      for (let p = node; p.parent; p = p.parent) path.unshift({ x: p.x * step, z: p.z * step });
      return path;
    }
    for (const [dx, dz] of dirs) {
      const x = node.x + dx;
      const z = node.z + dz;
      const id = key(x, z);
      const g = node.g + Math.hypot(dx, dz) * step;
      const next = { x: x * step, z: z * step };
      if ((best.get(id) ?? Infinity) <= g || !clearLine(node.parent ? pos : start, next, navigable)) continue;
      best.set(id, g);
      pending.push({ x, z, g, f: g + Math.hypot(next.x - end.x, next.z - end.z), parent: node });
    }
  }
  return [];
}

// Compatibility bridge to V2 archipelago terrain engine (terrain.js).
// All V1 exports above remain intact so /game3d V1 stays unbroken until T05 migrates the 3D scene.
export {
  WORLD_SIZE,
  WORLD_HALF,
  REGIONS,
  REGION_BY_ID,
  BRIDGES,
  TELEPORT_SPOTS_V2,
  terrainHeight,
  waterDepth,
  regionAt,
  regionMetaAt,
} from './terrain.js';
