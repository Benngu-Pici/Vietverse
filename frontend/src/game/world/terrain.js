// Analytic 140m x 140m archipelago terrain & navigation engine for Vietverse V2.
// Single source of truth shared by Archipelago.jsx (mesh), Water.jsx (depth/foam),
// MinimapHud.jsx (coastlines), Voyage.jsx (physics/boat/AI), and npcAnchors.js.

export const WORLD_SIZE = 140;
export const WORLD_HALF = WORLD_SIZE / 2; // 70m -> x, z in [-70, 70]
export const WATER_LEVEL = 0.0;
export const SEA_FLOOR = -1.45;
export const DRY_LAND_HEIGHT = 0.14;
export const WADE_MIN_HEIGHT = -0.22;
export const BOAT_MIN_DEPTH = 0.36; // terrainHeight <= -0.36 for safe hull clearance
export const BOAT_HEADROOM = 2.05; // minimum clearance under arch bridge
export const ARCH_THICKNESS = 0.32;
export const PLAYER_RADIUS = 0.25;
export const BOAT_HULL_RADIUS = 1.15;
export const MAX_WALK_SLOPE = 0.72;

export const CAMERA_ANGLE = (35 * Math.PI) / 180;

export const SPAWN_V2 = { x: 0, z: 3.5, facing: Math.PI };
export const MOORING_V2 = { x: 11.9, z: 9.0 };
export const SKIFF_START_V2 = { x: 13.5, z: 10.9, facing: -Math.PI * 0.65 };

export const REGIONS = [
  {
    id: 'lang',
    name: 'Làng Bến Vạn Sắc',
    shortName: 'Làng Bến',
    center: { x: 0, z: -2 },
    bounds: { minX: -18, maxX: 18, minZ: -18, maxZ: 18 },
  },
  {
    id: 'doi-truc',
    name: 'Đồi Trúc & Cổ Thành Bắc',
    shortName: 'Đồi Trúc',
    center: { x: 0, z: -40 },
    bounds: { minX: -24, maxX: 24, minZ: -62, maxZ: -20 },
  },
  {
    id: 'hai-dang',
    name: 'Vịnh San Hô & Đảo Hải Đăng',
    shortName: 'Hải Đăng',
    center: { x: 42, z: -1 },
    bounds: { minX: 24, maxX: 64, minZ: -20, maxZ: 18 },
  },
  {
    id: 'cho-noi',
    name: 'Chợ Nổi & Rừng Tràm Nam',
    shortName: 'Chợ Nổi',
    center: { x: 0, z: 38 },
    bounds: { minX: -24, maxX: 24, minZ: 22, maxZ: 60 },
  },
  {
    id: 'dao-suong-mu',
    name: 'Đảo Sương Mù · Miếu Cổ',
    shortName: 'Đảo Sương Mù',
    center: { x: -46.5, z: 4.5 },
    bounds: { minX: -64, maxX: -30, minZ: -12, maxZ: 22 },
  },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

export const TELEPORT_SPOTS_V2 = [
  { id: 'lang', label: 'Làng Bến', x: 0.0, z: 3.5, facing: Math.PI },
  { id: 'doi-truc', label: 'Đồi Trúc', x: 0.0, z: -26.5, facing: Math.PI },
  { id: 'hai-dang', label: 'Hải Đăng', x: 35.5, z: 2.0, facing: Math.PI * 0.45 },
  { id: 'cho-noi', label: 'Chợ Nổi', x: -1.5, z: 30.5, facing: 0.0 },
  { id: 'dao-suong-mu', label: 'Đảo Sương Mù', x: -40.5, z: 4.0, facing: -Math.PI * 0.5 },
];

export const MIST_BARRIER = {
  cx: -46.5,
  cz: 4.5,
  rx: 20.5,
  rz: 19.5,
};

// Landmark building footprints reserved on V2 terrain (walkable avoids interiors).
export const BUILDINGS_V2 = [
  { id: 'press_house', region: 'lang', x: -10.4, z: -8.5, w: 4.2, d: 3.2 },
  { id: 'village_shop', region: 'lang', x: 8.8, z: -8.6, w: 3.8, d: 2.8 },
  { id: 'lighthouse_tower', region: 'hai-dang', x: 54.0, z: -6.5, w: 3.8, d: 3.8 },
  { id: 'mist_shrine_hall', region: 'dao-suong-mu', x: -51.8, z: 4.0, w: 4.6, d: 4.2 },
];

// Unified bridge definitions shared by physics/navigation and T05 3D rendering.
// type 'arch': high timber arch bridge allowing sampan boats to pass underneath mid-span.
// type 'boardwalk': low wooden walkway over shallow lagoon (blocks boat underneath).
export const BRIDGES = [
  {
    id: 'south_arch',
    name: 'Cầu Vòm Gỗ Cao Nam',
    type: 'arch',
    x0: 0.0,
    z0: 12.0,
    x1: 0.0,
    z1: 25.8,
    halfWidth: 1.6,
    deckBaseY: 0.72,
    archPeakY: 3.25,
    archPower: 1.35,
  },
  {
    id: 'east_arch',
    name: 'Cầu Vòm Gỗ Cao Đông',
    type: 'arch',
    x0: 14.0,
    z0: 2.0,
    x1: 27.6,
    z1: 2.0,
    halfWidth: 1.6,
    deckBaseY: 0.74,
    archPeakY: 3.25,
    archPower: 1.35,
  },
  {
    id: 'cho_noi_east',
    name: 'Cầu Sàn Chợ Nổi Đông',
    type: 'boardwalk',
    x0: 2.8,
    z0: 34.4,
    x1: 7.4,
    z1: 38.0,
    halfWidth: 1.25,
    deckBaseY: 0.72,
    archPeakY: 0.8,
    archPower: 1.0,
  },
  {
    id: 'cho_noi_west',
    name: 'Cầu Sàn Chợ Nổi Tây',
    type: 'boardwalk',
    x0: -6.0,
    z0: 35.0,
    x1: -9.8,
    z1: 40.6,
    halfWidth: 1.25,
    deckBaseY: 0.72,
    archPeakY: 0.8,
    archPower: 1.0,
  },
];

// Precompute segment basis vectors for fast O(1) queries.
const BRIDGE_META = BRIDGES.map((b) => {
  const vx = b.x1 - b.x0;
  const vz = b.z1 - b.z0;
  const length = Math.hypot(vx, vz);
  return {
    ...b,
    length,
    tx: vx / length,
    tz: vz / length,
  };
});

// Explicit stair/ramp corridors where slope is smooth and guaranteed walkable.
const WALK_RAMPS = [
  // North causeway from lang (-14) to doi-truc Tier 1 (-22.5)
  { x0: 0.0, z0: -14.0, x1: 0.0, z1: -23.0, halfWidth: 3.6, y0: 0.72, y1: 1.15 },
  // Stone stair Tier 1 (-28.0) -> Tier 2 (-35.5)
  { x0: 0.0, z0: -28.0, x1: 0.0, z1: -35.8, halfWidth: 2.9, y0: 1.15, y1: 2.65 },
  // Stone stair Tier 2 (-41.5) -> Tier 3 (-47.6)
  { x0: 0.0, z0: -41.2, x1: 0.0, z1: -47.8, halfWidth: 2.7, y0: 2.65, y1: 4.65 },
  // East cove -> Lighthouse rocky headland path
  { x0: 38.0, z0: 1.5, x1: 47.0, z1: -4.2, halfWidth: 3.2, y0: 0.78, y1: 2.35 },
  // Mist Island landing terrace -> Ancient Shrine courtyard
  { x0: -36.0, z0: 4.2, x1: -42.5, z1: 4.0, halfWidth: 2.8, y0: 0.92, y1: 1.65 },
];

const RAMP_META = WALK_RAMPS.map((r) => {
  const vx = r.x1 - r.x0;
  const vz = r.z1 - r.z0;
  const length = Math.hypot(vx, vz);
  return {
    ...r,
    length,
    tx: vx / length,
    tz: vz / length,
  };
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Smooth maximum for organic terrain blending without sharp ridges.
function smax(a, b, k = 0.25) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return a * (1 - h) + b * h + k * h * (1 - h);
}

// Organic flat-topped island lobe tapering smoothly down to SEA_FLOOR.
function islandPlateau(x, z, cx, cz, rx, rz, topY, falloff = 5.0, wobbleAmp = 0.95) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  const normR = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  const wobble =
    wobbleAmp *
    (0.55 * Math.sin(angle * 3 + cx * 0.13) +
      0.3 * Math.cos(angle * 5 - cz * 0.17) +
      0.15 * Math.sin(angle * 7 + (cx + cz) * 0.11));
  const avgR = Math.sqrt(rx * rz);
  const signedDist = normR * avgR - (avgR + wobble);
  const t = 1 - smoothstep(-1.4, falloff, signedDist);
  return SEA_FLOOR + (topY - SEA_FLOOR) * t;
}

// Additive terrace raised cleanly above an existing island base.
function terraceLift(baseH, x, z, cx, cz, rx, rz, topY, falloff = 3.0, wobbleAmp = 0.55) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  const normR = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  const wobble =
    wobbleAmp *
    (0.6 * Math.sin(angle * 3 - cx * 0.11) + 0.4 * Math.cos(angle * 4 + cz * 0.15));
  const avgR = Math.sqrt(rx * rz);
  const signedDist = normR * avgR - (avgR + wobble);
  const t = 1 - smoothstep(-1.0, falloff, signedDist);
  if (t <= 0) return baseH;
  const target = baseH + (topY - baseH) * t;
  return smax(baseH, target, 0.14);
}

// Smooth raised stone/earth ramp corridor connecting two elevations.
function applyRamp(h, x, z, r) {
  const dx = x - r.x0;
  const dz = z - r.z0;
  const s = dx * r.tx + dz * r.tz;
  if (s < -2.6 || s > r.length + 2.6) return h;
  const perp = Math.abs(-dx * r.tz + dz * r.tx);
  const edgeWidth = r.halfWidth + 2.4;
  if (perp > edgeWidth) return h;

  const u = clamp(s / r.length, 0, 1);
  const rampY = r.y0 + (r.y1 - r.y0) * smoothstep(0, 1, u);
  const lateralMask = 1 - smoothstep(r.halfWidth - 0.3, edgeWidth, perp);
  const endMask =
    smoothstep(-2.4, 0.4, s) * (1 - smoothstep(r.length - 0.4, r.length + 2.4, s));
  const weight = lateralMask * endMask;
  if (weight <= 0) return h;

  // Blend cleanly toward rampY inside the corridor so stairs cut smoothly through steep cliff faces.
  const blended = h + (rampY - h) * weight;
  return smax(h, blended, 0.12) * (1 - weight * 0.65) + blended * (weight * 0.65);
}

// Analytical terrain heightfield (excludes elevated bridge decks; use surface() for walkable height).
export function terrainHeight(x, z) {
  let h = SEA_FLOOR;

  // 1. Làng Bến Vạn Sắc (central island)
  const langMain = islandPlateau(x, z, 0.0, -2.0, 13.6, 12.6, 0.72, 4.4, 0.75);
  const langSouthAbut = islandPlateau(x, z, 0.0, 11.4, 2.7, 2.2, 0.72, 2.5, 0.15);
  const langEastAbut = islandPlateau(x, z, 13.4, 2.0, 2.5, 2.5, 0.74, 2.4, 0.15);
  const langPierLobe = islandPlateau(x, z, 9.6, 6.2, 3.6, 3.4, 0.72, 3.0, 0.25);
  h = smax(h, langMain, 0.16);
  h = smax(h, langSouthAbut, 0.14);
  h = smax(h, langEastAbut, 0.14);
  h = smax(h, langPierLobe, 0.16);

  // Subtle flat circular plinth for Quảng Trường Trống Đồng Vietverse at (0, -2)
  const drumDist = Math.hypot(x, z + 2.0);
  if (drumDist < 7.8) {
    const plazaMask = 1 - smoothstep(6.2, 7.8, drumDist);
    h = h + (0.74 - h) * plazaMask;
  }

  // 2. Đồi Trúc & Cổ Thành Bắc (3-tier terraced hill reaching 4.65m)
  const hillBase = islandPlateau(x, z, 0.0, -37.5, 19.5, 18.8, 1.15, 5.2, 1.0);
  h = smax(h, hillBase, 0.18);
  // Tier 2: Rừng Trúc (2.65m)
  h = terraceLift(h, x, z, 1.0, -42.5, 14.5, 11.8, 2.65, 3.0, 0.55);
  // Tier 3: Đài Vọng Cảnh summit (4.65m, > 4.5m)
  h = terraceLift(h, x, z, 0.0, -51.8, 8.8, 7.0, 4.65, 2.6, 0.35);

  // 3. Vịnh San Hô & Đảo Hải Đăng Đông (east island: sandy cove + rocky lighthouse headland)
  const eastCove = islandPlateau(x, z, 35.8, 3.6, 9.6, 10.0, 0.78, 4.6, 0.75);
  const eastAbut = islandPlateau(x, z, 28.0, 2.0, 2.8, 2.5, 0.74, 2.4, 0.15);
  const eastHeadlandBase = islandPlateau(x, z, 50.2, -5.8, 11.2, 10.0, 1.12, 4.8, 0.85);
  let eastCombined = smax(eastCove, eastAbut, 0.14);
  eastCombined = smax(eastCombined, eastHeadlandBase, 0.22);
  eastCombined = terraceLift(eastCombined, x, z, 50.8, -6.0, 8.2, 7.2, 2.35, 3.4, 0.45);
  h = smax(h, eastCombined, 0.18);

  // Submerged coral reef shelf in Vịnh San Hô (visually shallow turquoise, still rowable < -0.48m)
  const reef1 = islandPlateau(x, z, 34.0, -10.5, 7.5, 4.2, -0.58, 3.5, 0.4);
  const reef2 = islandPlateau(x, z, 36.0, 16.0, 6.5, 3.8, -0.62, 3.2, 0.4);
  h = smax(h, reef1, 0.16);
  h = smax(h, reef2, 0.16);

  // 4. Chợ Nổi & Rừng Tràm Nam (3 river islets connected by wooden boardwalks)
  const southCenter = islandPlateau(x, z, -1.5, 31.8, 7.6, 5.6, 0.68, 3.6, 0.55);
  const southAbut = islandPlateau(x, z, 0.0, 26.2, 2.6, 2.2, 0.72, 2.3, 0.12);
  const southEastIslet = islandPlateau(x, z, 10.6, 40.8, 6.2, 5.2, 0.66, 3.5, 0.5);
  const southWestIslet = islandPlateau(x, z, -13.0, 44.0, 6.4, 5.4, 0.66, 3.5, 0.5);
  h = smax(h, southCenter, 0.16);
  h = smax(h, southAbut, 0.14);
  h = smax(h, southEastIslet, 0.16);
  h = smax(h, southWestIslet, 0.16);

  // 5. Đảo Sương Mù · Miếu Cổ Rồng Lạc Hồng (west island)
  const mistBase = islandPlateau(x, z, -46.5, 4.5, 13.0, 12.2, 0.92, 4.8, 0.85);
  const mistBeach = islandPlateau(x, z, -34.2, 4.4, 3.2, 3.4, 0.56, 3.2, 0.2);
  let mistCombined = smax(mistBase, mistBeach, 0.18);
  mistCombined = terraceLift(mistCombined, x, z, -47.2, 4.0, 7.6, 7.0, 1.65, 3.0, 0.35);
  h = smax(h, mistCombined, 0.18);

  // Apply gentle walkable stone/earth ramps & hill stairways
  for (let i = 0; i < RAMP_META.length; i++) {
    h = applyRamp(h, x, z, RAMP_META[i]);
  }

  // Subtle organic micro-relief away from flat drum plaza & deep seabed
  if (h > 0.25 && drumDist > 7.8) {
    const micro = 0.035 * Math.sin(x * 0.31 + z * 0.27) * Math.cos(x * 0.19 - z * 0.35);
    h += micro;
  }

  return h;
}

// Analytical water depth (> 0 where submerged).
export function waterDepth(x, z) {
  return Math.max(0, WATER_LEVEL - terrainHeight(x, z));
}

// Analytical water wave height matching Water.jsx GLSL shader.
export function waveHeight(x, z, t) {
  return (
    0.032 * Math.sin(x * 0.85 + t * 1.45) * Math.cos(z * 0.65 - t * 0.95) +
    0.018 * Math.sin(x * 1.9 - z * 1.35 + t * 2.1)
  );
}

// Finite-difference terrain normal & slope magnitude for shading and walkability.
export function terrainNormal(x, z, eps = 0.35) {
  const hL = terrainHeight(x - eps, z);
  const hR = terrainHeight(x + eps, z);
  const hD = terrainHeight(x, z - eps);
  const hU = terrainHeight(x, z + eps);
  const dhdx = (hR - hL) / (2 * eps);
  const dhdz = (hU - hD) / (2 * eps);
  const invLen = 1 / Math.hypot(dhdx, 1, dhdz);
  return { x: -dhdx * invLen, y: invLen, z: -dhdz * invLen };
}

export function terrainSlope(x, z, eps = 0.4) {
  const hL = terrainHeight(x - eps, z);
  const hR = terrainHeight(x + eps, z);
  const hD = terrainHeight(x, z - eps);
  const hU = terrainHeight(x, z + eps);
  return Math.hypot((hR - hL) / (2 * eps), (hU - hD) / (2 * eps));
}

function projectOntoBridge(x, z, b) {
  const dx = x - b.x0;
  const dz = z - b.z0;
  const s = dx * b.tx + dz * b.tz;
  const perp = Math.abs(-dx * b.tz + dz * b.tx);
  const t = clamp(s / b.length, 0, 1);
  return { s, perp, t };
}

function evaluateBridgeY(b, t) {
  const arch = Math.pow(Math.max(0, Math.sin(Math.PI * t)), b.archPower || 1.0);
  return b.deckBaseY + (b.archPeakY - b.deckBaseY) * arch;
}

// Returns bridge info if (x, z) lies on any bridge/boardwalk deck, else null.
export function bridgeAt(x, z, widthPad = 0) {
  for (let i = 0; i < BRIDGE_META.length; i++) {
    const b = BRIDGE_META[i];
    const { s, perp, t } = projectOntoBridge(x, z, b);
    if (s >= -0.25 && s <= b.length + 0.25 && perp <= b.halfWidth + widthPad) {
      return { bridge: b, s, perp, t, y: evaluateBridgeY(b, t) };
    }
  }
  return null;
}

export function bridgeDeckHeight(x, z) {
  const hit = bridgeAt(x, z, 0.05);
  return hit ? hit.y : -Infinity;
}

export function isOnBridge(x, z) {
  return bridgeAt(x, z, 0.02) !== null;
}

// Returns underside headroom above WATER_LEVEL if under a bridge, else Infinity.
export function bridgeClearance(x, z) {
  const hit = bridgeAt(x, z, 0.35);
  if (!hit) return Infinity;
  if (hit.bridge.type !== 'arch') return 0;
  return Math.max(0, hit.y - ARCH_THICKNESS - WATER_LEVEL);
}

// Effective walkable surface Y at (x, z) (takes bridge deck over terrain when standing on a bridge).
export function surface(x, z) {
  const h = terrainHeight(x, z);
  const deckY = bridgeDeckHeight(x, z);
  return deckY > h ? deckY : h;
}

export function isWading(x, z) {
  if (isOnBridge(x, z)) return false;
  const h = terrainHeight(x, z);
  return h < DRY_LAND_HEIGHT && h >= WADE_MIN_HEIGHT;
}

export function isInMistBarrier(x, z) {
  const dx = (x - MIST_BARRIER.cx) / MIST_BARRIER.rx;
  const dz = (z - MIST_BARRIER.cz) / MIST_BARRIER.rz;
  return dx * dx + dz * dz <= 1.0;
}

export function isMistBlocked(x, z, mistUnlocked = false) {
  return !mistUnlocked && isInMistBarrier(x, z);
}

function isOnRampCorridor(x, z) {
  for (let i = 0; i < RAMP_META.length; i++) {
    const r = RAMP_META[i];
    const dx = x - r.x0;
    const dz = z - r.z0;
    const s = dx * r.tx + dz * r.tz;
    const perp = Math.abs(-dx * r.tz + dz * r.tx);
    if (s >= -0.6 && s <= r.length + 0.6 && perp <= r.halfWidth + 0.2) {
      return true;
    }
  }
  return false;
}

function hitsBuilding(x, z, pad = PLAYER_RADIUS) {
  for (let i = 0; i < BUILDINGS_V2.length; i++) {
    const b = BUILDINGS_V2[i];
    if (Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) {
      return true;
    }
  }
  return false;
}

// Walkability query for player on foot & NPC anchor placement.
// Note: mistUnlocked defaults to true for terrain queries (e.g. NPC anchors & debug teleport);
// pass { mistUnlocked: false } when enforcing the mist wall during live gameplay.
export function walkable(x, z, options = {}) {
  const { mistUnlocked = true } = options;
  if (Math.abs(x) > WORLD_HALF - 1.0 || Math.abs(z) > WORLD_HALF - 1.0) return false;
  if (!mistUnlocked && isInMistBarrier(x, z)) return false;

  // Check bridge railings & decks first
  for (let i = 0; i < BRIDGE_META.length; i++) {
    const b = BRIDGE_META[i];
    const { s, perp } = projectOntoBridge(x, z, b);
    if (s >= -0.15 && s <= b.length + 0.15) {
      // Inside walkable deck width
      if (perp <= b.halfWidth - PLAYER_RADIUS) return true;
      // Railing band over open water/abutment sides prevents stepping sideways off bridge
      if (s > 0.6 && s < b.length - 0.6 && perp <= b.halfWidth + PLAYER_RADIUS) {
        return false;
      }
    }
  }

  const h = terrainHeight(x, z);
  if (h < WADE_MIN_HEIGHT) return false;

  if (hitsBuilding(x, z, PLAYER_RADIUS)) return false;

  // Allow explicit stair/ramp corridors even where surrounding cliffs are steep
  if (!isOnRampCorridor(x, z) && terrainSlope(x, z) > MAX_WALK_SLOPE) {
    return false;
  }

  return true;
}

// Sampan boat navigability query.
// Allows rowing freely across open sea, channels, and directly UNDER High Arch Bridges,
// while blocking island shores, low boardwalks, arch abutments, and Mist Barrier when locked.
export function canRow(x, z, options = {}) {
  const { mistUnlocked = false } = options;
  const bound = WORLD_HALF - 2.0;
  if (Math.abs(x) > bound || Math.abs(z) > bound) return false;
  if (!mistUnlocked && isInMistBarrier(x, z)) return false;

  // Sample conservative hull envelope so boat never clips shores or shallows
  const r = BOAT_HULL_RADIUS;
  if (
    terrainHeight(x, z) > -BOAT_MIN_DEPTH ||
    terrainHeight(x + r, z) > -0.22 ||
    terrainHeight(x - r, z) > -0.22 ||
    terrainHeight(x, z + r) > -0.22 ||
    terrainHeight(x, z - r) > -0.22
  ) {
    return false;
  }

  // Check bridges: low boardwalks block boats; arch bridges allow passing where headroom >= BOAT_HEADROOM
  for (let i = 0; i < BRIDGE_META.length; i++) {
    const b = BRIDGE_META[i];
    const { s, perp, t } = projectOntoBridge(x, z, b);
    if (s >= -r && s <= b.length + r && perp <= b.halfWidth + r) {
      if (b.type !== 'arch') return false;
      const deckY = evaluateBridgeY(b, t);
      const clearance = deckY - ARCH_THICKNESS - WATER_LEVEL;
      if (clearance < BOAT_HEADROOM) return false;
    }
  }

  return true;
}

// Find the closest valid dry shoreline landing point for disembarking from the sampan.
// Never lands on top of an elevated arch bridge deck.
export function landingFor(x, z, options = {}) {
  const { mistUnlocked = false, maxRadius = 3.8 } = options;
  if (!mistUnlocked && isInMistBarrier(x, z)) return null;

  // Prioritize radial search starting from closest rings so player steps cleanly onto nearest shore.
  const rings = [1.2, 1.8, 2.4, 3.0, maxRadius].filter((d) => d <= maxRadius);
  const steps = 16;
  let best = null;
  let bestScore = Infinity;

  for (let ri = 0; ri < rings.length; ri++) {
    const dist = rings[ri];
    for (let ai = 0; ai < steps; ai++) {
      const ang = (ai / steps) * Math.PI * 2;
      const lx = x + Math.cos(ang) * dist;
      const lz = z + Math.sin(ang) * dist;
      if (!mistUnlocked && isInMistBarrier(lx, lz)) continue;
      if (isOnBridge(lx, lz)) continue;
      const h = terrainHeight(lx, lz);
      if (h < DRY_LAND_HEIGHT || h > 1.25) continue;
      if (!walkable(lx, lz, { mistUnlocked })) continue;
      const score = dist + Math.abs(h - 0.55) * 0.4;
      if (score < bestScore) {
        bestScore = score;
        best = { x: lx, z: lz, y: h, region: regionAt(lx, lz) };
      }
    }
    if (best) return best;
  }

  return null;
}

// Classify any (x, z) coordinate into one of the 5 canonical archipelago regions.
export function regionAt(x, z) {
  if (x <= -24 && z >= -20 && z <= 28) return 'dao-suong-mu';
  if (z <= -19 && x >= -28 && x <= 26) return 'doi-truc';
  if (x >= 21 && z >= -26 && z <= 26) return 'hai-dang';
  if (z >= 20 && x >= -32 && x <= 32) return 'cho-noi';
  if (Math.hypot(x, z + 2) <= 22) return 'lang';

  // Fallback for outer open-sea corners: nearest region center.
  let bestId = 'lang';
  let bestD = Infinity;
  for (let i = 0; i < REGIONS.length; i++) {
    const r = REGIONS[i];
    const d = Math.hypot(x - r.center.x, z - r.center.z);
    if (d < bestD) {
      bestD = d;
      bestId = r.id;
    }
  }
  return bestId;
}

export function regionMetaAt(x, z) {
  return REGION_BY_ID[regionAt(x, z)] || REGION_BY_ID.lang;
}

function clearLine(a, b, navigable, sampleStep = 0.25) {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(dist / sampleStep));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (!navigable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

// Bounded A* pathfinder tuned for the 140m x 140m archipelago (both walking and rowing).
export function routeTo(start, end, navigable = walkable, options = {}) {
  if (!navigable(end.x, end.z)) return [];
  const step = options.step ?? 0.9;
  const maxNodes = options.maxNodes ?? 2600;
  const lineStep = Math.min(0.28, step * 0.35);

  if (clearLine(start, end, navigable, lineStep)) return [{ x: end.x, z: end.z }];

  const key = (ix, iz) => `${ix},${iz}`;
  const sx = Math.round(start.x / step);
  const sz = Math.round(start.z / step);
  const root = {
    ix: sx,
    iz: sz,
    g: 0,
    f: Math.hypot(start.x - end.x, start.z - end.z),
    parent: null,
  };
  const open = [root];
  const best = new Map([[key(sx, sz), 0]]);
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

  let expanded = 0;
  while (open.length && expanded < maxNodes) {
    // Pick lowest f-score node
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const node = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();
    expanded++;

    const pos = node.parent ? { x: node.ix * step, z: node.iz * step } : start;
    if (node.g > (best.get(key(node.ix, node.iz)) ?? Infinity) + 1e-6) continue;

    if (
      Math.hypot(pos.x - end.x, pos.z - end.z) <= step * 1.8 &&
      clearLine(pos, end, navigable, lineStep)
    ) {
      const path = [{ x: end.x, z: end.z }];
      for (let p = node; p.parent; p = p.parent) {
        path.unshift({ x: p.ix * step, z: p.iz * step });
      }
      return path;
    }

    for (let d = 0; d < dirs.length; d++) {
      const [dx, dz] = dirs[d];
      const nx = node.ix + dx;
      const nz = node.iz + dz;
      const next = { x: nx * step, z: nz * step };
      if (Math.abs(next.x) > WORLD_HALF - 1 || Math.abs(next.z) > WORLD_HALF - 1) continue;

      const g = node.g + Math.hypot(dx, dz) * step;
      const id = key(nx, nz);
      if ((best.get(id) ?? Infinity) <= g) continue;
      if (!clearLine(pos, next, navigable, lineStep)) continue;

      best.set(id, g);
      open.push({
        ix: nx,
        iz: nz,
        g,
        f: g + Math.hypot(next.x - end.x, next.z - end.z),
        parent: node,
      });
    }
  }

  return [];
}
