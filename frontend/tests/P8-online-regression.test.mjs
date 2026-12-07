// Test hồi quy Pha 8 (T21, T31, T22, T32): bảo vệ hành vi V1/V2 & Pha 7 không bị gãy khi thêm chat + phòng 3D.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ground from '../src/game/world/ground.js';
import { REGIONS, SPAWN_V2, TELEPORT_SPOTS_V2, walkable } from '../src/game/world/terrain.js';
import { CARD_CATALOG, DECK_CARDS, getCardById } from '../src/game/content/cardCatalog.js';
import { DEFAULT_ONLINE_CONFIG, ONLINE_ROOT, paths } from '../src/online/config.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

describe('Hồi quy Pha 8 · Bảo vệ điều khiển, địa hình, cardCatalog, Pha 7 & rules cũ', () => {
  test('controls/input.jsx giữ nguyên bỏ qua INPUT/TEXTAREA để gõ chat không di chuyển nhân vật (không sửa sai)', () => {
    const src = fs.readFileSync(path.join(SRC_DIR, 'game/controls/input.jsx'), 'utf8');
    assert.match(src, /tag === 'INPUT' \|\| tag === 'TEXTAREA'/, 'controls/input.jsx phải bỏ qua phím khi focus ở INPUT/TEXTAREA');
  });

  test('terrain.js & ground.js giữ đủ 5 vùng đảo, SPAWN_V2 và các export tương thích V1', () => {
    assert.deepEqual(
      REGIONS.map((r) => r.id),
      ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu']
    );
    assert.equal(walkable(SPAWN_V2.x, SPAWN_V2.z), true);
    for (const spot of TELEPORT_SPOTS_V2) {
      assert.equal(walkable(spot.x, spot.z), true, `điểm dịch chuyển ${spot.id} phải đứng được`);
    }
    assert.equal(typeof ground.surface, 'function');
    assert.equal(typeof ground.canRow, 'function');
  });

  test('cardCatalog.js giữ nguyên API cũ the1–the7 và DECK_CARDS 58 lá', () => {
    assert.equal(CARD_CATALOG.length, 7);
    assert.equal(DECK_CARDS.length, 58);
    assert.equal(getCardById('the1')?.seal, 1);
    assert.equal(getCardById('the7')?.seal, 7);
  });

  test('online/config.js và createOnline giữ nguyên các path & service Pha 7 (profile, presence, friends)', async () => {
    assert.equal(ONLINE_ROOT, 'online');
    assert.equal(DEFAULT_ONLINE_CONFIG.maxRoomSize, 8);
    assert.equal(DEFAULT_ONLINE_CONFIG.positionHz, 4);
    assert.equal(DEFAULT_ONLINE_CONFIG.chatHistory, 30);
    assert.equal(paths.profile('u1'), 'online/profiles/u1');
    assert.equal(paths.presence('u1'), 'online/presence/u1');
    assert.equal(paths.friends('u1', 'u2'), 'online/friends/u1/u2');
    assert.equal(paths.blocks('u1', 'u2'), 'online/blocks/u1/u2');

    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });
    const pA = await a.profile.ensureProfile({ name: 'An Nhiên' });
    const pB = await b.profile.ensureProfile({ name: 'Minh Khang' });
    assert.equal(pA.uid, 'uidA');
    assert.equal(pB.uid, 'uidB');

    const stop = await a.presence.start({ playing: true });
    await a.friends.send('uidB');
    await b.friends.accept('uidA');
    await be.flush();
    assert.ok(be.dump('online/friends/uidA/uidB'));
    await stop();
  });

  test('Rules dự thi giữ nhánh Pha 7 và chuyển $legacy sang bản lưu', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const legacy = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.legacy.json'), 'utf8'));
    assert.ok(legacy.rules.$legacy);
    assert.equal(json.rules.$legacy, undefined);
    assert.match(json.rules.players.$uid['.read'], /auth\.uid == \$uid/);
    const online = json.rules?.online;
    for (const key of ['config', 'profiles', 'friendCodes', 'presence', 'friendRequests', 'friendRequestsSent', 'friends', 'blocks']) {
      assert.ok(online?.[key], `database.rules.json mất nhánh Pha 7: online.${key}`);
    }
  });
});
