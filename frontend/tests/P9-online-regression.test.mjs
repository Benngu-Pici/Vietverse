// Test hồi quy Pha 9 (T23, T33, T24): bảo vệ câu đố solo T10, hành vi Pha 7–8, minimap không đội, bundle & rules cũ.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ground from '../src/game/world/ground.js';
import { REGIONS, SPAWN_V2, walkable } from '../src/game/world/terrain.js';
import {
  STONE_LANTERNS,
  STONE_REWARD,
  activatePuzzle,
  createPuzzleActivity,
  findPuzzleAction,
} from '../src/game/world/puzzleActivity.js';
import { CARD_CATALOG, DECK_CARDS, getCardById } from '../src/game/content/cardCatalog.js';
import { DEFAULT_ONLINE_CONFIG, paths } from '../src/online/config.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';
import { activeChannel, chatViewReducer, initialChatView } from '../src/online/logic/chatView.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

describe('Hồi quy Pha 9 · Bảo vệ câu đố solo T10, dịch vụ Pha 7–8, tiến trình cũ & cô lập bundle', () => {
  test('Câu đố Trụ Đèn Đá solo (T10) hoàn thành trọn vẹn 1010 → 1054 → 2010 và mở rương Mảnh Ấn 3', () => {
    const activity = createPuzzleActivity();
    const progress = { puzzleSteps: {}, lighthouseLit: false };
    const recorded = [];
    const drumSite = { x: 0, z: 0, y: 0, drumRadius: 1.5 };

    for (const site of STONE_LANTERNS) {
      const action = findPuzzleAction(activity, {
        player: { x: site.x, y: site.y, z: site.z },
        lantern: { x: site.x, y: site.y + 0.72, z: site.z },
        night: true,
        progress,
        drumSite,
        bestDistance: Infinity,
      });
      assert.equal(action?.kind, 'stone');
      assert.equal(action?.site?.id, site.id);
      assert.equal(action?.disabled, false);

      activatePuzzle(activity, action, {
        time: 10,
        playSound: () => {},
        record: (patch) => {
          recorded.push(patch);
          Object.assign(progress.puzzleSteps, patch.puzzleSteps || {});
        },
        notify: () => {},
      });
    }

    assert.equal(progress.puzzleSteps.stoneGate, true, 'thắp đủ 3 trụ solo phải mở stoneGate');

    const chestAction = findPuzzleAction(activity, {
      player: { x: STONE_REWARD.x, y: STONE_REWARD.y, z: STONE_REWARD.z },
      lantern: { x: STONE_REWARD.x, y: STONE_REWARD.y + 0.72, z: STONE_REWARD.z },
      night: true,
      progress,
      drumSite,
      bestDistance: Infinity,
    });
    assert.equal(chestAction?.kind, 'stone-reward');
    activatePuzzle(activity, chestAction, {
      time: 12,
      playSound: () => {},
      record: (patch) => {
        recorded.push(patch);
        Object.assign(progress.puzzleSteps, patch.puzzleSteps || {});
      },
      notify: () => {},
    });
    assert.equal(progress.puzzleSteps.stoneReward, true);
    assert.equal(recorded.some((r) => r.heritageSeals?.the3 === true), true, 'phải nhận Mảnh Ấn 3 (the3)');
  });

  test('Dịch vụ Pha 7–8 (profile, presence, friends, chat vùng/DM, rooms không preferRoomIds) và chatView không gãy', async () => {
    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });

    assert.equal(DEFAULT_ONLINE_CONFIG.maxRoomSize, 8);
    assert.equal(paths.regionChat('lang'), 'online/chat/region/lang');
    assert.equal(paths.roomSeats('kp-1', 0), 'online/rooms/kp-1/seats/0');

    await a.profile.ensureProfile({ name: 'An Nhiên' });
    await b.profile.ensureProfile({ name: 'Bình Minh' });
    await a.friends.send('uidB');
    await b.friends.accept('uidA');

    const regionMsg = await a.chat.sendRegion('lang', 'xin chào làng bến', 'An');
    assert.equal(regionMsg.text, 'xin chào làng bến');
    be.advance(2000);
    const dmMsg = await a.chat.sendDm('uidB', 'chào bạn thân');
    assert.equal(dmMsg.text, 'chào bạn thân');

    const joined = await a.rooms.join({ name: 'An', color: 'blue', pose: { x: 0, z: 3.5, facing: 0, aboard: false } });
    assert.equal(joined.roomId, 'kp-1');
    assert.equal(joined.seat, 0);
    await a.rooms.leave();

    let s = initialChatView('lang');
    assert.equal(activeChannel(s), 'region:lang');
    s = chatViewReducer(s, { type: 'openDm', uid: 'uidB' });
    assert.equal(activeChannel(s), 'dm:uidB');
  });

  test('V1 ground.js, terrain.js 5 vùng, cardCatalog the1–the7 & 58 lá giữ nguyên', () => {
    assert.equal(typeof ground.surface, 'function');
    assert.equal(typeof ground.canRow, 'function');
    assert.deepEqual(REGIONS.map((r) => r.id), ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu']);
    assert.equal(walkable(SPAWN_V2.x, SPAWN_V2.z), true);
    assert.equal(CARD_CATALOG.length, 7);
    assert.equal(DECK_CARDS.length, 58);
    assert.equal(getCardById('the3')?.seal, 3);
  });

  test('useHarborProgress.js giữ nguyên các API cũ và database.rules.json giữ đủ nhánh Pha 7–8 + $legacy', () => {
    const progressSrc = fs.readFileSync(path.join(SRC_DIR, 'game/progress/useHarborProgress.js'), 'utf8');
    for (const sym of ['REWARD_PER_CARD', 'NIGHT_CLUE_BONUS_HINTS', 'recordPrinted', 'recordExpedition', 'shopAction', 'recordRaceResult']) {
      assert.ok(progressSrc.includes(sym), `useHarborProgress.js mất biểu tượng cũ: ${sym}`);
    }

    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    assert.ok(json.rules?.$legacy, 'database.rules.json mất khối $legacy');
    const online = json.rules?.online;
    for (const k of ['config', 'profiles', 'friendCodes', 'presence', 'friends', 'blocks', 'dm', 'chatMeta', 'reports', 'rooms']) {
      assert.ok(online?.[k], `database.rules.json mất nhánh cũ: online.${k}`);
    }
    assert.ok(online?.chat?.region, 'database.rules.json mất nhánh online.chat.region');
  });

  test('Cô lập bundle trang chủ: HomePage.jsx & App.jsx không import online/; GameRoute.jsx không import tĩnh online/transport', () => {
    const homeSrc = fs.readFileSync(path.join(SRC_DIR, 'pages/HomePage.jsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(SRC_DIR, 'App.jsx'), 'utf8');
    const routeSrc = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');

    assert.doesNotMatch(homeSrc, /online\//, 'HomePage.jsx không được import online/');
    assert.doesNotMatch(appSrc, /online\//, 'App.jsx không được import online/');
    assert.doesNotMatch(routeSrc, /^import\s+.*from\s+['"][^'"]*online\/transport/m, 'GameRoute.jsx không được import tĩnh online/transport');
  });
});
