import assert from 'node:assert/strict';
import { NPC_ANCHORS, getNpcAnchor } from '../frontend/src/game/content/npcAnchors.js';
import {
  BRIDGES,
  BOAT_HEADROOM,
  DRY_LAND_HEIGHT,
  REGIONS,
  SKIFF_START_V2,
  SPAWN_V2,
  TELEPORT_SPOTS_V2,
  WORLD_SIZE,
  bridgeClearance,
  canRow,
  isInMistBarrier,
  isOnBridge,
  landingFor,
  regionAt,
  routeTo,
  surface,
  terrainHeight,
  walkable,
} from '../frontend/src/game/world/terrain.js';
import * as groundBridge from '../frontend/src/game/world/ground.js';

// 1. Basic world & compatibility bridge checks
assert.equal(WORLD_SIZE, 140, 'WORLD_SIZE must be 140m');
assert.equal(REGIONS.length, 5, 'Must define exactly 5 archipelago regions');
assert.equal(typeof groundBridge.surface, 'function', 'ground.js V1 surface export must remain intact');
assert.equal(typeof groundBridge.terrainHeight, 'function', 'ground.js should bridge terrainHeight');
assert.equal(typeof groundBridge.regionAt, 'function', 'ground.js should bridge regionAt');

// 2. All 12 NPC anchors (V2 coordinates) are dry, walkable, match regionAt, and >= 3m apart
const anchorReport = [];
for (let i = 0; i < NPC_ANCHORS.length; i++) {
  const a = getNpcAnchor(NPC_ANCHORS[i].id, 'v2');
  const h = terrainHeight(a.x, a.z);
  const reg = regionAt(a.x, a.z);
  assert.ok(
    h >= DRY_LAND_HEIGHT,
    `Anchor "${a.id}" at V2 (${a.x}, ${a.z}) is below dry land (h=${h.toFixed(2)}m)`
  );
  assert.ok(
    walkable(a.x, a.z),
    `Anchor "${a.id}" at V2 (${a.x}, ${a.z}) is NOT walkable (h=${h.toFixed(2)}m)`
  );
  assert.equal(
    reg,
    a.region,
    `Anchor "${a.id}" expected region "${a.region}", got "${reg}"`
  );
  anchorReport.push(`${a.id}@${reg}(y=${h.toFixed(2)}m)`);

  for (let j = i + 1; j < NPC_ANCHORS.length; j++) {
    const b = getNpcAnchor(NPC_ANCHORS[j].id, 'v2');
    const dist = Math.hypot(a.x - b.x, a.z - b.z);
    assert.ok(
      dist >= 3.0,
      `V2 anchors "${a.id}" and "${b.id}" are too close (${dist.toFixed(2)}m < 3m)`
    );
  }
}

// 3. All 5 V2 teleport spots & spawn are walkable and match their region
assert.ok(walkable(SPAWN_V2.x, SPAWN_V2.z), 'SPAWN_V2 must be walkable');
for (const spot of TELEPORT_SPOTS_V2) {
  assert.ok(
    walkable(spot.x, spot.z),
    `Teleport spot "${spot.id}" (${spot.x}, ${spot.z}) must be walkable`
  );
  assert.equal(
    regionAt(spot.x, spot.z),
    spot.id,
    `Teleport spot "${spot.id}" must map to region "${spot.id}"`
  );
}

// 4. Doi Truc has 3 distinct terraced tiers reaching > 4.0m (target ~4.5m)
const tier1Y = terrainHeight(-2.5, -26.0); // hill_gate
const tier2Y = terrainHeight(8.5, -38.5); // hill_bamboo
const tier3Y = terrainHeight(0.0, -52.0); // hill_lookout
assert.ok(tier1Y >= 0.9 && tier1Y <= 1.6, `Doi Truc Tier 1 out of range: ${tier1Y.toFixed(2)}m`);
assert.ok(tier2Y >= 2.2 && tier2Y <= 3.1, `Doi Truc Tier 2 out of range: ${tier2Y.toFixed(2)}m`);
assert.ok(tier3Y > 4.2, `Doi Truc Tier 3 must be > 4.2m (target ~4.5m), got ${tier3Y.toFixed(2)}m`);
assert.ok(tier2Y - tier1Y >= 1.0 && tier3Y - tier2Y >= 1.5, 'Doi Truc tiers must step up clearly');

// Continuous walking path from lang plaza up all 3 tiers to hill_lookout
const walkToSummit = routeTo(
  { x: SPAWN_V2.x, z: SPAWN_V2.z },
  { x: 0.0, z: -52.0 },
  walkable,
  { step: 0.9, maxNodes: 4000 }
);
assert.ok(walkToSummit.length > 0, 'Must be able to walk continuously from lang up to Doi Truc summit');

// Continuous walking path from lang across east_arch to east_cove and east_lighthouse
const walkToLighthouse = routeTo(
  { x: SPAWN_V2.x, z: SPAWN_V2.z },
  { x: 49.5, z: -6.0 },
  walkable,
  { step: 0.9, maxNodes: 5000 }
);
assert.ok(walkToLighthouse.length > 0, 'Must be able to walk from lang over east_arch to east_lighthouse');

// Continuous walking path from lang across south_arch to cho-noi islets via boardwalks
const walkToSouthMarket = routeTo(
  { x: SPAWN_V2.x, z: SPAWN_V2.z },
  { x: -4.0, z: 32.0 },
  walkable,
  { step: 0.9, maxNodes: 4000 }
);
assert.ok(walkToSouthMarket.length > 0, 'Must be able to walk from lang over south_arch to south_market');

const walkToFlowerboat = routeTo(
  { x: -4.0, z: 32.0 },
  { x: 9.5, z: 40.5 },
  walkable,
  { step: 0.85, maxNodes: 3000 }
);
assert.ok(walkToFlowerboat.length > 0, 'Must be able to walk via boardwalk to south_flowerboat');

const walkToFishing = routeTo(
  { x: -4.0, z: 32.0 },
  { x: -12.5, z: 44.0 },
  walkable,
  { step: 0.85, maxNodes: 3000 }
);
assert.ok(walkToFishing.length > 0, 'Must be able to walk via boardwalk to south_fishing');

// 5. High Arch Bridges: high clearance underneath, valid deck height on top
const southArch = BRIDGES.find((b) => b.id === 'south_arch');
const eastArch = BRIDGES.find((b) => b.id === 'east_arch');
assert.ok(southArch && eastArch, 'Both south_arch and east_arch must be defined');

const southMidX = 0.0;
const southMidZ = 18.9;
assert.ok(isOnBridge(southMidX, southMidZ), 'Center of south_arch must register as bridge');
assert.ok(surface(southMidX, southMidZ) > 3.0, 'south_arch deck must rise above 3.0m');
assert.ok(
  bridgeClearance(southMidX, southMidZ) >= BOAT_HEADROOM,
  `south_arch clearance too low: ${bridgeClearance(southMidX, southMidZ).toFixed(2)}m`
);
assert.ok(canRow(southMidX, southMidZ), 'Boat MUST be able to row directly under south_arch');

const eastMidX = 20.8;
const eastMidZ = 2.0;
assert.ok(isOnBridge(eastMidX, eastMidZ), 'Center of east_arch must register as bridge');
assert.ok(surface(eastMidX, eastMidZ) > 3.0, 'east_arch deck must rise above 3.0m');
assert.ok(
  bridgeClearance(eastMidX, eastMidZ) >= BOAT_HEADROOM,
  `east_arch clearance too low: ${bridgeClearance(eastMidX, eastMidZ).toFixed(2)}m`
);
assert.ok(canRow(eastMidX, eastMidZ), 'Boat MUST be able to row directly under east_arch');

// 6. Boat navigation (canRow) connects East -> under Arch Bridges -> West & South
assert.ok(canRow(SKIFF_START_V2.x, SKIFF_START_V2.z), 'SKIFF_START_V2 must be in rowable water');

// Direct East -> straight under south_arch -> West channel check (every 1m along z = 18.9)
for (let x = 21; x >= -23; x -= 1) {
  assert.ok(
    canRow(x, 18.9, { mistUnlocked: false }),
    `East-to-West channel under south_arch blocked at (${x}, 18.9), h=${terrainHeight(x, 18.9).toFixed(2)}`
  );
}

// Direct South-East -> straight under east_arch -> North-East bay check (every 1m along x = 20.8)
for (let z = 18; z >= -16; z -= 1) {
  assert.ok(
    canRow(20.8, z, { mistUnlocked: false }),
    `South-to-North channel under east_arch blocked at (20.8, ${z}), h=${terrainHeight(20.8, z).toFixed(2)}`
  );
}

// A* boat route from East bay -> West sea -> South floating market lagoon
const rowEastToWest = routeTo(
  { x: 20.8, z: 18.9 },
  { x: -22.0, z: 18.9 },
  (x, z) => canRow(x, z, { mistUnlocked: false }),
  { step: 1.4, maxNodes: 3000 }
);
assert.ok(rowEastToWest.length > 0, 'Boat route from East under bridge to West must succeed');

const rowEastToSouth = routeTo(
  { x: 20.8, z: 18.9 },
  { x: 0.0, z: 54.0 },
  (x, z) => canRow(x, z, { mistUnlocked: false }),
  { step: 1.5, maxNodes: 4000 }
);
assert.ok(rowEastToSouth.length > 0, 'Boat route from East to South Cho Noi lagoon must succeed');

// 7. Mist Island barrier blocks locked boats and opens cleanly when mistUnlocked === true
const mistApproach = { x: -28.5, z: 4.5 };
assert.ok(isInMistBarrier(mistApproach.x, mistApproach.z), 'Mist approach must lie inside Mist Barrier');
assert.equal(
  canRow(mistApproach.x, mistApproach.z, { mistUnlocked: false }),
  false,
  'canRow must block Mist Island approach when mistUnlocked is false'
);
assert.equal(
  canRow(mistApproach.x, mistApproach.z, { mistUnlocked: true }),
  true,
  'canRow must allow Mist Island approach when mistUnlocked is true'
);

const rowToMist = routeTo(
  { x: SKIFF_START_V2.x, z: SKIFF_START_V2.z },
  mistApproach,
  (x, z) => canRow(x, z, { mistUnlocked: true }),
  { step: 1.5, maxNodes: 4000 }
);
assert.ok(rowToMist.length > 0, 'Unlocked boat must route from SKIFF_START_V2 under bridge to Mist Island');

// 8. landingFor checks across shores & non-landing under arch bridge
assert.equal(
  landingFor(southMidX, southMidZ, { mistUnlocked: true }),
  null,
  'Must NOT land onto elevated arch bridge deck from water underneath'
);
const mistLandingLocked = landingFor(mistApproach.x, mistApproach.z, { mistUnlocked: false });
assert.equal(mistLandingLocked, null, 'Must NOT disembark on Mist Island while locked');

const mistLandingOpen = landingFor(mistApproach.x, mistApproach.z, { mistUnlocked: true });
assert.ok(mistLandingOpen, 'Unlocked boat near Mist Island beach must find valid landingFor');
assert.equal(mistLandingOpen.region, 'dao-suong-mu', 'Mist landing must be in dao-suong-mu');

const villageLanding = landingFor(SKIFF_START_V2.x, SKIFF_START_V2.z, { mistUnlocked: false });
assert.ok(
  villageLanding && villageLanding.region === 'lang',
  'Boat at SKIFF_START_V2 near lang SE pier must find valid landingFor in lang'
);

const eastLanding = landingFor(25.2, 6.5, { mistUnlocked: false });
assert.ok(eastLanding && eastLanding.region === 'hai-dang', 'Boat near hai-dang cove must find valid landingFor');

const southLanding = landingFor(18.0, 41.0, { mistUnlocked: false });
assert.ok(southLanding && southLanding.region === 'cho-noi', 'Boat near cho-noi SE islet must find valid landingFor');

console.log('PASS verify-t04-terrain:');
console.log(`  - 12 V2 NPC anchors walkable & >= 3m apart: ${anchorReport.join(', ')}`);
console.log(`  - Doi Truc 3 tiers: T1=${tier1Y.toFixed(2)}m -> T2=${tier2Y.toFixed(2)}m -> T3=${tier3Y.toFixed(2)}m (summit path ${walkToSummit.length} pts)`);
console.log(`  - Arch clearance: south_arch=${bridgeClearance(southMidX, southMidZ).toFixed(2)}m, east_arch=${bridgeClearance(eastMidX, eastMidZ).toFixed(2)}m`);
console.log(`  - Boat routes: East->West (${rowEastToWest.length} pts), East->South (${rowEastToSouth.length} pts), Start->Mist (${rowToMist.length} pts)`);
console.log(`  - Mist barrier locked=blocked, unlocked=passable & landable at (${mistLandingOpen.x.toFixed(1)}, ${mistLandingOpen.z.toFixed(1)})`);
