// Test hồi quy nền: bảo vệ các API đang chạy. QA bổ sung test theo task vào frontend/tests/Txx-*.test.mjs.
// Chạy: node --test frontend/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NPC_ANCHORS, getNpcAnchor } from '../src/game/content/npcAnchors.js';
import { walkable } from '../src/game/world/terrain.js';
import { CARD_CATALOG, getCardById, getCardImage, DECK_CARDS, getDeckCard } from '../src/game/content/cardCatalog.js';

test('12 ô neo NPC V2 đều đứng được', () => {
  assert.equal(NPC_ANCHORS.length, 12);
  for (const { id } of NPC_ANCHORS) {
    const a = getNpcAnchor(id, 'v2');
    assert.ok(walkable(a.x, a.z), `ô neo ${id} không đứng được`);
  }
});

test('API lá bài cũ the1–the7 giữ nguyên', () => {
  assert.equal(CARD_CATALOG.length, 7);
  for (let i = 1; i <= 7; i += 1) {
    const card = getCardById(`the${i}`);
    assert.equal(card.seal, i);
    assert.equal(getCardImage(`the${i}`), card.image);
  }
  assert.equal(getCardById('khong-co'), null);
});

test('Bộ bài mới đủ 58 lá, có ảnh và mặt sau', () => {
  assert.equal(DECK_CARDS.length, 58);
  const count = (type) => DECK_CARDS.filter((c) => c.type === type).length;
  assert.deepEqual([count('thuong'), count('phep'), count('dacbiet')], [40, 16, 2]);
  for (const c of DECK_CARDS) {
    assert.match(c.image, /^\/assets\/cards\/full\/.+\.webp$/);
    assert.match(c.back, /^\/assets\/cards\/full\/.+\.webp$/);
    if (c.type === 'thuong') assert.ok(c.description, `${c.id} thiếu mô tả`);
  }
  assert.equal(getDeckCard('do-0').name, 'Nhà tù Côn Đảo');
});
