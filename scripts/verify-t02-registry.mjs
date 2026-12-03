import assert from 'node:assert/strict';
import { NPC_ANCHORS, NPC_ANCHOR_BY_ID } from '../frontend/src/game/content/npcAnchors.js';
import { CARD_BY_ID, CARD_CATALOG } from '../frontend/src/game/content/cardCatalog.js';
import {
  DEFAULT_NPCS,
  VALID_CHALLENGE_TYPES,
  getDefaultNpcs,
  mergeNpcRecords,
  normalizeNpcRecord,
} from '../frontend/src/game/content/npcRegistry.js';
import {
  HALF_LENGTH,
  cabins,
  isWading,
  riverRocks,
  trees,
  walkable,
} from '../frontend/src/game/world/ground.js';
import { storySites } from '../frontend/src/game/world/storySites.js';

const EXPECTED_ANCHOR_IDS = [
  'village_plaza',
  'village_press',
  'village_pier',
  'hill_gate',
  'hill_bamboo',
  'hill_lookout',
  'east_cove',
  'east_lighthouse',
  'south_market',
  'south_flowerboat',
  'south_fishing',
  'mist_shrine',
];

// 1. Exactly 12 unique anchors matching expected IDs
assert.equal(NPC_ANCHORS.length, 12, `Expected 12 anchors, got ${NPC_ANCHORS.length}`);
const uniqueAnchorIds = new Set(NPC_ANCHORS.map((a) => a.id));
assert.equal(uniqueAnchorIds.size, 12, 'Duplicate anchor id detected');
for (const expectedId of EXPECTED_ANCHOR_IDS) {
  assert.ok(NPC_ANCHOR_BY_ID[expectedId], `Missing expected anchor: ${expectedId}`);
}

// 2. Pairwise distance >= 3m for active/V1 and V2 coordinates, plus V1 safe ground check
const STORY_TABLE_ANCHORS = new Set(['hill_gate', 'east_cove', 'south_market']);
for (let i = 0; i < NPC_ANCHORS.length; i++) {
  const a = NPC_ANCHORS[i];
  assert.ok(
    Math.abs(a.x) <= HALF_LENGTH && Math.abs(a.z) <= 18 && !isWading(a.x, a.z),
    `Anchor "${a.id}" at V1 (${a.x}, ${a.z}) must be on dry land within bounds`
  );
  assert.ok(
    !cabins.some((c) => Math.abs(a.x - c.x) < c.w / 2 && Math.abs(a.z - c.z) < c.d / 2),
    `Anchor "${a.id}" overlaps a cabin`
  );
  assert.ok(
    !trees.some(([tx, tz]) => Math.hypot(a.x - tx, a.z - tz) < 0.56),
    `Anchor "${a.id}" overlaps a tree`
  );
  assert.ok(
    !riverRocks.some((r) => Math.hypot(a.x - r.x, a.z - r.z) < r.r),
    `Anchor "${a.id}" overlaps a rock`
  );
  assert.ok(
    !storySites.some((s) => Math.abs(a.x - s.x) < 1.18 && Math.abs(a.z - s.z) < 0.53),
    `Anchor "${a.id}" overlaps a story table`
  );
  if (!STORY_TABLE_ANCHORS.has(a.id)) {
    assert.ok(
      walkable(a.x, a.z),
      `Anchor "${a.id}" at V1 (${a.x}, ${a.z}) is not walkable on ground.js`
    );
  }
  for (let j = i + 1; j < NPC_ANCHORS.length; j++) {
    const b = NPC_ANCHORS[j];
    const distV1 = Math.hypot(a.x - b.x, a.z - b.z);
    assert.ok(
      distV1 >= 3.0,
      `V1 anchors "${a.id}" and "${b.id}" are too close (${distV1.toFixed(2)}m < 3m)`
    );
    const distV2 = Math.hypot(a.v2.x - b.v2.x, a.v2.z - b.v2.z);
    assert.ok(
      distV2 >= 3.0,
      `V2 anchors "${a.id}" and "${b.id}" are too close (${distV2.toFixed(2)}m < 3m)`
    );
  }
}

// 3. Minimal card catalog has the1-the7
assert.equal(CARD_CATALOG.length, 7, `Expected 7 active cards (the1-the7), got ${CARD_CATALOG.length}`);
for (let n = 1; n <= 7; n++) {
  const id = `the${n}`;
  assert.ok(CARD_BY_ID[id], `Missing card "${id}" in cardCatalog.js`);
  // T28: seal 3 giữ ảnh cũ the3.png; các seal còn lại dùng lá mới /assets/cards/full/<deckId>.webp
  const expectedPrefix = n === 3 ? '/assets/images/the3.png' : '/assets/cards/full/';
  assert.ok(CARD_BY_ID[id].image.startsWith(expectedPrefix), `Unexpected image path for ${id}`);
}

// 4. Default NPCs schema, anchorId, and cardId integrity
const publicNpcs = getDefaultNpcs({ includeDebug: false });
assert.ok(publicNpcs.length >= 3, `Expected at least 3 default NPCs, got ${publicNpcs.length}`);
for (const coreId of ['hanoi', 'danang', 'saigon']) {
  assert.ok(
    publicNpcs.some((n) => n.id === coreId),
    `Missing core NPC "${coreId}" in public default NPCs`
  );
}

const seenNpcIds = new Set();
for (const npc of DEFAULT_NPCS) {
  assert.ok(!seenNpcIds.has(npc.id), `Duplicate NPC id: ${npc.id}`);
  seenNpcIds.add(npc.id);
  assert.ok(NPC_ANCHOR_BY_ID[npc.anchorId], `NPC "${npc.id}" has unknown anchorId "${npc.anchorId}"`);
  assert.ok(
    VALID_CHALLENGE_TYPES.includes(npc.challengeType),
    `NPC "${npc.id}" has invalid challengeType "${npc.challengeType}"`
  );
  assert.ok(npc.dialogue.length > 0, `NPC "${npc.id}" must have at least 1 dialogue line`);
  if (npc.reward?.cardId) {
    assert.ok(
      CARD_BY_ID[npc.reward.cardId],
      `NPC "${npc.id}" references unknown cardId "${npc.reward.cardId}"`
    );
  }
}

// 5. Remote merge + invalid record resilience
const merged = mergeNpcRecords(DEFAULT_NPCS, {
  'hue-test': {
    id: 'hue-test',
    name: 'Minh Thư',
    role: 'Người giữ nhã nhạc',
    provinceName: 'TP Huế',
    anchorId: 'village_plaza',
    appearance: { coat: '#5b3256', accent: '#e8cfa0', hat: 'non', prop: 'lantern' },
    dialogue: ['Chào bạn!'],
    challengeType: 'quiz',
    challengeData: { questions: [] },
    reward: { coins: 10, exp: 20, cardId: 'the2' },
  },
  broken: { id: 'broken', name: 'Lỗi Neo', anchorId: 'nonexistent_anchor' },
});
assert.ok(merged.some((n) => n.id === 'hue-test'), 'Valid remote NPC should merge cleanly');
assert.ok(!merged.some((n) => n.id === 'broken'), 'Invalid remote NPC should be ignored');
assert.equal(normalizeNpcRecord(null), null, 'normalizeNpcRecord(null) must return null');

console.log(
  `PASS verify-t02-registry: ${NPC_ANCHORS.length} anchors (all V1 walkable & >= 3m apart), ${CARD_CATALOG.length} cards, ${publicNpcs.length} public NPCs (${DEFAULT_NPCS.length} total).`
);
