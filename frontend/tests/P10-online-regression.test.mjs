// Test hồi quy Pha 10 (T25, T34, T26): bảo vệ đua thuyền solo T12, cardCatalog/DECK_CARDS,
// địa hình V1/V2, dịch vụ online Pha 7–9, rewardClaims coop & cô lập bundle trang chủ.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ground from '../src/game/world/ground.js';
import { REGIONS, SPAWN_V2, canRow, walkable } from '../src/game/world/terrain.js';
import {
  RACE_BOOST,
  RACE_GATES,
  RACE_MOORING,
  RACE_REWARD,
  RACE_SECONDS,
  crossesRaceGate,
  raceBoostAt,
} from '../src/game/content/boatRace.js';
import { SHOP_ITEM_BY_ID } from '../src/game/content/shopItems.js';
import {
  CARD_BY_ID,
  CARD_CATALOG,
  DECK_CARDS,
  getCardById,
  getCardImage,
  getDeckCard,
} from '../src/game/content/cardCatalog.js';
import { DEFAULT_ONLINE_CONFIG, paths } from '../src/online/config.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';
import { COOP_BY_ID, COOP_REWARD, evaluateCoop } from '../src/online/logic/coop.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

describe('Hồi quy Pha 10 · Bảo vệ đua solo T12, thẻ bài cũ/mới, địa hình & dịch vụ Pha 7–9', () => {
  test('Đua thuyền solo T12 (boatRace.js & Mái Chèo Nhanh) không bị thay đổi đường đua hay phần thưởng', () => {
    assert.equal(RACE_SECONDS, 45);
    assert.deepEqual(RACE_REWARD, { coins: 18, seal: 'the5' });
    assert.deepEqual(RACE_MOORING, { x: 8.25, z: 33.25 });
    assert.equal(RACE_GATES.length, 11);
    assert.equal(RACE_BOOST, 1.5);
    assert.equal(SHOP_ITEM_BY_ID['fast-oar']?.speed, 3.5);

    // Kiểm hàm crossesRaceGate và raceBoostAt trên cổng 1
    const g1 = RACE_GATES[1];
    assert.equal(crossesRaceGate(g1, g1.x - g1.dx, g1.z - g1.dz, g1.x + g1.dx, g1.z + g1.dz), true);
    assert.equal(crossesRaceGate(g1, g1.x + g1.dx, g1.z + g1.dz, g1.x - g1.dx, g1.z - g1.dz), false);
    const bx = g1.x + Math.sin(g1.boostYaw) * 1.5;
    const bz = g1.z + Math.cos(g1.boostYaw) * 1.5;
    assert.equal(raceBoostAt(g1, bx, bz), true);
  });

  test('API cardCatalog cũ (the1–the7) và DECK_CARDS 58 lá giữ nguyên cấu trúc', () => {
    assert.equal(CARD_CATALOG.length, 7);
    for (let i = 1; i <= 7; i += 1) {
      const id = `the${i}`;
      const card = getCardById(id);
      assert.ok(card, `thiếu lá cũ ${id}`);
      assert.equal(card.seal, i);
      assert.equal(CARD_BY_ID[id], card);
      assert.equal(getCardImage(id), card.image);
    }
    assert.equal(DECK_CARDS.length, 58);
    assert.equal(getDeckCard('do-0')?.thumb, '/assets/cards/thumb/do-0.webp');
  });

  test('Địa hình V1 ground.js & V2 terrain.js (5 vùng, walkable, canRow) giữ nguyên', () => {
    assert.equal(typeof ground.surface, 'function');
    assert.equal(typeof ground.canRow, 'function');
    assert.deepEqual(REGIONS.map((r) => r.id), ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu']);
    assert.equal(walkable(SPAWN_V2.x, SPAWN_V2.z), true);
    assert.equal(canRow(RACE_MOORING.x, RACE_MOORING.z), true);
  });

  test('Dịch vụ online Pha 7–9 (profile, friends, chat, rooms, teams, coop & rewardClaims coop) hoạt động bình thường', async () => {
    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });

    assert.equal(DEFAULT_ONLINE_CONFIG.maxRoomSize, 8);
    assert.equal(paths.coop('kp-1', 'coop-ruong-dong-tam'), 'online/coop/kp-1/coop-ruong-dong-tam');
    assert.equal(paths.rewardClaims('uidA', 'c1'), 'online/rewardClaims/uidA/c1');

    await a.profile.ensureProfile({ name: 'An Nhiên' });
    await b.profile.ensureProfile({ name: 'Bình Minh' });
    await a.friends.send('uidB');
    await b.friends.accept('uidA');

    const teamId = await a.teams.create('An');
    await a.teams.invite('uidB');
    await b.teams.accept(teamId);

    const teamMsg = await a.chat.sendTeam(teamId, 'sẵn sàng đua thuyền', 'An');
    assert.equal(teamMsg.text, 'sẵn sàng đua thuyền');

    const chest = COOP_BY_ID['coop-ruong-dong-tam'];
    await a.coop.activate('kp-1', chest.id, chest.sites[0].id);
    await b.coop.activate('kp-1', chest.id, chest.sites[1].id);
    const acts = be.dump(paths.coopActs('kp-1', chest.id));
    const ev = evaluateCoop(chest, acts, { now: be.client('uidA').now(), teamUids: ['uidA', 'uidB'] });
    assert.equal(ev.done, true);
    const committed = await a.coop.commitResult('kp-1', chest, ev, teamId);
    assert.equal(committed, true);

    const claim = await a.coop.claim('kp-1', chest);
    assert.deepEqual(claim?.reward, COOP_REWARD);
    assert.equal(await a.coop.claim('kp-1', chest), null);
  });

  test('useHarborProgress giữ API cũ, database.rules.json giữ đủ nhánh Pha 7–9 + $legacy và trang chủ không import online/deckCards', () => {
    const progressSrc = fs.readFileSync(path.join(SRC_DIR, 'game/progress/useHarborProgress.js'), 'utf8');
    for (const sym of ['grantOnlineReward', 'recordRaceResult', 'recordPrinted', 'recordExpedition', 'shopAction']) {
      assert.ok(progressSrc.includes(sym), `useHarborProgress.js mất biểu tượng: ${sym}`);
    }

    const rules = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8')).rules;
    assert.ok(rules?.$legacy, 'database.rules.json mất khối $legacy');
    for (const k of ['config', 'profiles', 'friendCodes', 'presence', 'friends', 'blocks', 'dm', 'chatMeta', 'reports', 'rooms', 'teams', 'teamOf', 'teamInbox', 'coop', 'rewardClaims']) {
      assert.ok(rules?.online?.[k], `database.rules.json mất nhánh cũ online.${k}`);
    }
    assert.ok(JSON.stringify(rules.online.rewardClaims).includes('coop'), 'rewardClaims phải giữ nguyên nhánh coop của T24');

    const homeSrc = fs.readFileSync(path.join(SRC_DIR, 'pages/HomePage.jsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(SRC_DIR, 'App.jsx'), 'utf8');
    const routeSrc = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');
    assert.doesNotMatch(homeSrc, /online\/|deckCards|cardCatalog/, 'HomePage.jsx không được import online/ hay deckCards');
    assert.doesNotMatch(appSrc, /online\/|deckCards/, 'App.jsx không được import online/ hay deckCards');
    assert.doesNotMatch(routeSrc, /^import\s+.*from\s+['"][^'"]*online\/transport/m, 'GameRoute.jsx không được import tĩnh online/transport');
  });
});
