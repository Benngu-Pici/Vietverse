import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  buildMapPois,
  clampViewport,
  distanceMeters,
  mapDetailTier,
  panViewport,
  screenToWorld,
  worldToScreen,
  zoomViewportAt,
} from '../src/game/ui/mapViewport.js';
import { getDefaultNpcs } from '../src/game/content/npcRegistry.js';

test('World <-> Screen projection is invertible across pan & zoom', () => {
  const view = clampViewport({ cx: 12, cz: -18, zoom: 2.2 });
  const screen = worldToScreen(35.5, 4.2, view, 800, 600);
  const back = screenToWorld(screen.x, screen.y, view, 800, 600);
  assert.ok(Math.abs(back.x - 35.5) < 1e-6);
  assert.ok(Math.abs(back.z - 4.2) < 1e-6);
});

test('Zooming around cursor anchor preserves the world coordinate under the cursor', () => {
  const start = clampViewport({ cx: 0, cz: 0, zoom: 1.2 });
  const anchorX = 620;
  const anchorY = 180;
  const before = screenToWorld(anchorX, anchorY, start, 800, 600);
  const zoomed = zoomViewportAt(start, 1.8, anchorX, anchorY, 800, 600);
  const after = screenToWorld(anchorX, anchorY, zoomed, 800, 600);
  assert.ok(zoomed.zoom > start.zoom);
  assert.ok(Math.abs(after.x - before.x) < 1e-4);
  assert.ok(Math.abs(after.z - before.z) < 1e-4);
});

test('Pan & zoom stay clamped within archipelago bounds and valid LOD tiers', () => {
  const extreme = panViewport({ cx: 0, cz: 0, zoom: 1 }, -99999, 99999, 600, 600);
  assert.ok(extreme.cx <= 70 && extreme.cx >= -70);
  assert.ok(extreme.cz <= 70 && extreme.cz >= -70);

  const tooLow = clampViewport({ cx: 0, cz: 0, zoom: 0.1 });
  const tooHigh = clampViewport({ cx: 0, cz: 0, zoom: 99 });
  assert.equal(tooLow.zoom, MAP_MIN_ZOOM);
  assert.equal(tooHigh.zoom, MAP_MAX_ZOOM);

  assert.equal(mapDetailTier(1.0), 'overview');
  assert.equal(mapDetailTier(1.6), 'district');
  assert.equal(mapDetailTier(2.5), 'street');
  assert.equal(distanceMeters(0, 0, 3, 4), 5);
});

test('buildMapPois builds landmarks, NPCs and visible treasures respecting mist lock', () => {
  const npcs = getDefaultNpcs({ includeDebug: false, includeStories: true });
  const lockedPois = buildMapPois({ npcs, progress: { puzzleSteps: {}, treasuresFound: {} }, mistUnlocked: false });
  const mistLandmark = lockedPois.find((p) => p.id === 'lm:mist_shrine_hall');
  assert.ok(mistLandmark && mistLandmark.locked === true);

  const unlockedPois = buildMapPois({ npcs, progress: { puzzleSteps: { fireflies: true }, treasuresFound: {} }, mistUnlocked: true });
  assert.equal(unlockedPois.find((p) => p.id === 'lm:mist_shrine_hall').locked, false);
  assert.ok(unlockedPois.some((p) => p.category === 'npc'));
  assert.ok(unlockedPois.some((p) => p.category === 'treasure'));
});
