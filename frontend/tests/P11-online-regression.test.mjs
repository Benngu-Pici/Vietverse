// Test hồi quy Pha 11 (T27): bảo vệ hosting firebase.json, cấu trúc nhánh database.rules.json,
// toàn bộ dịch vụ online Pha 7–10, FriendsPanel/ChatPanel/MatchLobby/RemoteLabels, playtest-harbor cũ,
// địa hình V1/V2, cardCatalog cũ/mới, đua solo T12 & cô lập chunk trang chủ.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ground from '../src/game/world/ground.js';
import { REGIONS, SPAWN_V2, canRow, walkable } from '../src/game/world/terrain.js';
import {
  CARD_BY_ID,
  CARD_CATALOG,
  DECK_CARDS,
  getCardById,
  getCardImage,
  getDeckCard,
} from '../src/game/content/cardCatalog.js';
import { RACE_GATES, RACE_MOORING, RACE_REWARD, RACE_SECONDS } from '../src/game/content/boatRace.js';
import { DEFAULT_ONLINE_CONFIG, paths } from '../src/online/config.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';
import { COOP_BY_ID, COOP_REWARD, evaluateCoop } from '../src/online/logic/coop.js';
import { createQuizPlugin } from '../src/online/logic/quiz.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

describe('Hồi quy Pha 11 · Bảo vệ hành vi hiện có trước và sau siết an toàn T27', () => {
  test('firebase.json giữ nguyên cấu hình hosting (public, rewrites SPA, CORS headers glb/gltf/mind)', () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'firebase.json'), 'utf8'));
    assert.equal(cfg?.hosting?.public, 'frontend/dist');
    assert.ok(
      Array.isArray(cfg?.hosting?.rewrites)
        && cfg.hosting.rewrites.some((r) => r.source === '**' && r.destination === '/index.html'),
      'firebase.json phải giữ nguyên rewrite SPA tới /index.html'
    );
    assert.ok(
      Array.isArray(cfg?.hosting?.headers)
        && cfg.hosting.headers.some((h) => String(h.source || '').includes('glb')),
      'firebase.json phải giữ nguyên header CORS cho glb/gltf/mind'
    );
  });

  test('database.rules.json giữ nguyên JSON hợp lệ và đủ toàn bộ nhánh online Pha 7–10', () => {
    const parsed = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const online = parsed?.rules?.online;
    assert.ok(online, 'database.rules.json phải có rules.online');
    for (const k of [
      'config',
      'profiles',
      'friendCodes',
      'presence',
      'friendRequests',
      'friendRequestsSent',
      'friends',
      'blocks',
      'chat',
      'dm',
      'dmIndex',
      'dmRead',
      'chatMeta',
      'reports',
      'admins',
      'rooms',
      'teams',
      'teamOf',
      'teamInbox',
      'coop',
      'lobbies',
      'matches',
      'leaderboards',
      'rewardClaims',
    ]) {
      assert.ok(online[k], `database.rules.json mất nhánh online.${k}`);
    }
    assert.ok(online.chat?.region && online.chat?.team, 'online.chat phải giữ đủ region và team');
    assert.ok(
      online.matches?.$match?.seats
        && online.matches?.$match?.players
        && online.matches?.$match?.scores
        && online.matches?.$match?.answers
        && online.matches?.$match?.result,
      'online.matches.$match phải giữ đủ seats, players, scores, answers, result'
    );
  });

  test('Chu trình dịch vụ online Pha 7–10 (profile, presence, friends, report/block, chat, room, team, coop, quiz) hoạt động trơn tru', async () => {
    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });

    assert.equal(DEFAULT_ONLINE_CONFIG.maxRoomSize, 8);
    assert.equal(paths.profile('uidA'), 'online/profiles/uidA');

    await a.profile.ensureProfile({ name: 'An Nhiên' });
    await b.profile.ensureProfile({ name: 'Bình Minh' });

    await a.friends.send('uidB');
    await b.friends.accept('uidA');

    const repId = await a.chat.report({
      target: 'uidB',
      channel: 'region:lang',
      messageId: '',
      text: 'kiểm thử',
      reason: 'other',
    });
    assert.ok(repId, 'chat.report phải tạo được mã báo cáo');

    const teamId = await a.teams.create('An');
    await a.teams.invite('uidB');
    await b.teams.accept(teamId);
    const tMsg = await a.chat.sendTeam(teamId, 'chào đồng đội', 'An');
    assert.equal(tMsg.text, 'chào đồng đội');

    const chest = COOP_BY_ID['coop-ruong-dong-tam'];
    await a.coop.activate('kp-1', chest.id, chest.sites[0].id);
    await b.coop.activate('kp-1', chest.id, chest.sites[1].id);
    const ev = evaluateCoop(chest, be.dump(paths.coopActs('kp-1', chest.id)), {
      now: be.client('uidA').now(),
      teamUids: ['uidA', 'uidB'],
    });
    assert.equal(ev.done, true);
    assert.equal(await a.coop.commitResult('kp-1', chest, ev, teamId), true);
    const coopClaim = await a.coop.claim('kp-1', chest);
    assert.deepEqual(coopClaim?.reward, COOP_REWARD);

    const quizPlugin = createQuizPlugin(DECK_CARDS);
    const joinedA = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.open('kp-1', 'quiz', { name: 'Bình' });
    await a.matches.setReady(joinedA.matchId, true);
    await b.matches.setReady(joinedA.matchId, true);
    await a.matches.start(joinedA.matchId);
    be.advance(5500);
    await a.matches.submitAnswer(joinedA.matchId, 0, 0);
    be.advance(100_000);
    await a.matches.heartbeat(joinedA.matchId);
    const snapBefore = be.dump(paths.match(joinedA.matchId));
    const action = await a.matches.runHostDuties(snapBefore, 'uidA', quizPlugin);
    assert.equal(action, 'finalize');
    const finished = be.dump(paths.match(joinedA.matchId));
    assert.equal(finished.phase, 'result');
    assert.ok(finished.result?.rank?.uidA && finished.result?.rank?.uidB);
  });

  test('API cũ (ground V1, terrain V2, cardCatalog the1–the7 & 58 lá, boatRace solo, useHarborProgress) không bị gãy', () => {
    assert.equal(typeof ground.surface, 'function');
    assert.equal(typeof ground.canRow, 'function');
    assert.deepEqual(REGIONS.map((r) => r.id), ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu']);
    assert.equal(walkable(SPAWN_V2.x, SPAWN_V2.z), true);
    assert.equal(canRow(RACE_MOORING.x, RACE_MOORING.z), true);

    assert.equal(CARD_CATALOG.length, 7);
    for (let i = 1; i <= 7; i += 1) {
      const id = `the${i}`;
      const card = getCardById(id);
      assert.ok(card);
      assert.equal(CARD_BY_ID[id], card);
      assert.equal(getCardImage(id), card.image);
    }
    assert.equal(DECK_CARDS.length, 58);
    assert.equal(getDeckCard('do-0')?.thumb, '/assets/cards/thumb/do-0.webp');

    assert.equal(RACE_SECONDS, 45);
    assert.equal(RACE_GATES.length, 11);
    assert.deepEqual(RACE_REWARD, { coins: 18, seal: 'the5' });

    const progressSrc = fs.readFileSync(path.join(SRC_DIR, 'game/progress/useHarborProgress.js'), 'utf8');
    for (const sym of ['grantOnlineReward', 'recordRaceResult', 'recordPrinted', 'recordExpedition', 'shopAction']) {
      assert.ok(progressSrc.includes(sym), `useHarborProgress.js mất biểu tượng ${sym}`);
    }
  });

  test('Cô lập chunk trang chủ và hành vi mặc định của FriendsPanel & playtest-harbor.mjs được giữ nguyên', () => {
    const homeSrc = fs.readFileSync(path.join(SRC_DIR, 'pages/HomePage.jsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(SRC_DIR, 'App.jsx'), 'utf8');
    const routeSrc = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');
    assert.doesNotMatch(homeSrc, /online\/|deckCards|cardCatalog/, 'HomePage.jsx không được import online/ hay deckCards');
    assert.doesNotMatch(appSrc, /online\/|deckCards/, 'App.jsx không được import online/ hay deckCards');
    assert.doesNotMatch(routeSrc, /^import\s+.*from\s+['"][^'"]*online\/transport/m, 'GameRoute.jsx không được import tĩnh online/transport');

    const friendsSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/FriendsPanel.jsx'), 'utf8');
    for (const sym of ['ProfileFriendsSection', 'actions.accept', 'actions.remove', 'actions.block', 'actions.unblock', 'actions.importLegacy']) {
      assert.ok(friendsSrc.includes(sym), `FriendsPanel.jsx phải giữ nguyên ${sym}`);
    }

    const playtestSrc = fs.readFileSync(path.join(REPO_ROOT, 'scripts/playtest-harbor.mjs'), 'utf8');
    for (const sym of ['verifyRubbings', 'verifySkiff', 'pngDownload', '/minigame', 'dayScreenshot', 'festivalScreenshot']) {
      assert.ok(playtestSrc.includes(sym), `scripts/playtest-harbor.mjs phải giữ nguyên luồng cũ (${sym})`);
    }
  });

  test('Hồi quy T35: deckCards giữ nguyên 58 lá gồm do-0, rankScores vẫn so t khi khác t, quiz & race không đổi', async () => {
    const { MATCH_TYPES, rankScores } = await import('../src/online/logic/matchMachine.js');
    // T35 chỉ loại do-0 trong cardDuel.js, tuyệt đối không xóa do-0 khỏi deckCards.js hay cardCatalog.js.
    assert.equal(DECK_CARDS.length, 58, 'deckCards.js phải giữ nguyên 58 lá');
    const do0 = DECK_CARDS.find((c) => c.id === 'do-0');
    assert.ok(do0, 'DECK_CARDS phải giữ nguyên lá do-0 (Nhà tù Côn Đảo)');
    assert.equal(do0.type, 'thuong');
    assert.equal(getDeckCard('do-0')?.id, 'do-0');

    // rankScores dùng chung cho T25/T26/T34: cùng điểm s nhưng khác t thì t nhỏ hơn vẫn xếp trên.
    const ranked = rankScores({ a: { s: 5, t: 8000 }, b: { s: 5, t: 15000 } }, ['a', 'b'], 45000);
    assert.deepEqual(ranked, [
      { uid: 'a', r: 1, s: 5, t: 8000 },
      { uid: 'b', r: 2, s: 5, t: 15000 },
    ]);

    // Thông số quiz & race giữ nguyên sau khi T35 bật duel.
    assert.deepEqual(
      { enabled: MATCH_TYPES.quiz.enabled, maxPlayers: MATCH_TYPES.quiz.maxPlayers, durationMs: MATCH_TYPES.quiz.durationMs, maxScore: MATCH_TYPES.quiz.maxScore },
      { enabled: true, maxPlayers: 8, durationMs: 96000, maxScore: 8000 }
    );
    assert.deepEqual(
      { enabled: MATCH_TYPES.race.enabled, maxPlayers: MATCH_TYPES.race.maxPlayers, durationMs: MATCH_TYPES.race.durationMs, maxScore: MATCH_TYPES.race.maxScore },
      { enabled: true, maxPlayers: 8, durationMs: 45000, maxScore: 10 }
    );
  });
});
