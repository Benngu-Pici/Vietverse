// T25 — Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao.
// Spec: docs/specs/T25.md (mục 1–8).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';
import { paths } from '../src/online/config.js';
import { dayKey } from '../src/online/logic/coop.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadMatchMachine = () => import('../src/online/logic/matchMachine.js');
const loadMatchService = () => import('../src/online/transport/matchService.js');

/** Tạo bản ghi trận mẫu cho unit test logic thuần. */
function makeMatch(overrides = {}) {
  return {
    type: 'quiz',
    room: 'kp-1',
    host: 'a',
    createdAt: 0,
    phase: 'lobby',
    phaseAt: 0,
    seed: 42,
    seats: { 0: 'a', 1: 'b' },
    players: {
      a: { n: 'An', seat: 0, j: 10, ready: true, hb: 1000 },
      b: { n: 'Bình', seat: 1, j: 20, ready: true, hb: 1000 },
    },
    ...overrides,
  };
}

/** Tạo backend + 3 client A, B, C với loại quiz được bật sẵn qua config.matchTypesEnabled. */
function makeOnlineTrio(config = { matchTypesEnabled: ['quiz'] }) {
  const be = createMemoryBackend();
  const storeA = be.client('uidA');
  const storeB = be.client('uidB');
  const storeC = be.client('uidC');
  const a = createOnline({ store: storeA, config });
  const b = createOnline({ store: storeB, config });
  const c = createOnline({ store: storeC, config });
  return { be, storeA, storeB, storeC, a, b, c };
}

describe('T25 · Hằng số, paths & logic thuần matchMachine (online/logic/matchMachine.js)', () => {
  test('Hằng số MATCH_*, MATCH_TYPES, MATCH_REWARDS, DEFAULT_PLUGIN và paths mới trong config.js', async () => {
    const mod = await loadMatchMachine();

    assert.equal(mod.MATCH_COUNTDOWN_MS, 5000);
    assert.equal(mod.MATCH_GRACE_MS, 2000);
    assert.equal(mod.MATCH_HB_MS, 5000);
    assert.equal(mod.MATCH_STALE_MS, 15000);
    assert.equal(mod.LOBBY_MAX_MS, 5 * 60 * 1000);
    assert.equal(mod.MATCH_RESULT_HOLD_MS, 30000);
    assert.equal(mod.MATCH_MIN_PLAYERS, 2);
    assert.equal(mod.MATCH_REWARD_DAILY_CAP, 10);
    assert.equal(mod.MATCH_ID_RE.test('AbCdEfGhIj01234567_-'), true);
    assert.equal(mod.MATCH_ID_RE.test('short'), false);

    assert.equal(mod.MATCH_TYPES.quiz.minPlayers, 2);
    assert.equal(mod.MATCH_TYPES.quiz.maxPlayers, 8);
    assert.equal(mod.MATCH_TYPES.quiz.durationMs, 96000);
    assert.equal(mod.MATCH_TYPES.quiz.maxScore, 8000);
    assert.equal(mod.MATCH_TYPES.race.durationMs, 45000);
    assert.equal(mod.MATCH_TYPES.race.maxScore, 10);
    assert.equal(mod.MATCH_TYPES.duel.maxPlayers, 2);
    assert.equal(mod.MATCH_TYPES.duel.durationMs, 300000);
    assert.equal(typeof mod.MATCH_TYPES.duel.enabled, 'boolean');

    assert.deepEqual(mod.MATCH_REWARDS[1], { coins: 15, exp: 10 });
    assert.deepEqual(mod.MATCH_REWARDS[2], { coins: 10, exp: 6 });
    assert.deepEqual(mod.MATCH_REWARDS[3], { coins: 6, exp: 4 });
    assert.deepEqual(mod.MATCH_REWARDS.other, { coins: 3, exp: 2 });
    assert.equal(typeof mod.DEFAULT_PLUGIN?.scoresOf, 'function');
    assert.deepEqual(mod.DEFAULT_PLUGIN.scoresOf({ scores: { a: { s: 10, t: 500, d: 1 } } }), {
      a: { s: 10, t: 500, d: 1 },
    });
    assert.deepEqual(mod.DEFAULT_PLUGIN.scoresOf({}), {});

    // Path builders trong config.js
    assert.equal(typeof paths.lobby, 'function', 'config.js thiếu paths.lobby');
    assert.equal(typeof paths.match, 'function', 'config.js thiếu paths.match');
    assert.equal(typeof paths.leaderboard, 'function', 'config.js thiếu paths.leaderboard');
    assert.equal(paths.lobby('kp-1'), 'online/lobbies/kp-1');
    assert.equal(paths.lobby('kp-1', 'quiz'), 'online/lobbies/kp-1/quiz');
    assert.equal(paths.match('m123'), 'online/matches/m123');
    assert.equal(paths.match('m123', 'scores/uidA'), 'online/matches/m123/scores/uidA');
    assert.equal(paths.leaderboard('quiz'), 'online/leaderboards/quiz');
    assert.equal(paths.leaderboard('quiz', 'uidA'), 'online/leaderboards/quiz/uidA');
  });

  test('Ca 1: derivePhase suy ra countdown / playing / finishing / lobby / stale / result / cancelled đúng mốc thời gian', async () => {
    const { derivePhase } = await loadMatchMachine();

    const mCd = makeMatch({
      phase: 'countdown',
      startAt: 1000,
      endAt: 46000,
      roster: { a: true, b: true },
      players: {
        a: { n: 'An', seat: 0, j: 10, ready: true, hb: 46000 },
        b: { n: 'Bình', seat: 1, j: 20, ready: true, hb: 46000 },
      },
    });
    assert.equal(derivePhase(mCd, 500), 'countdown');
    assert.equal(derivePhase(mCd, 1000), 'playing');
    assert.equal(derivePhase(mCd, 45999), 'playing');
    assert.equal(derivePhase(mCd, 46000), 'finishing');

    // Roster không còn ai sống và quá endAt + GRACE + STALE → stale
    const mDead = makeMatch({
      phase: 'countdown',
      startAt: 1000,
      endAt: 46000,
      roster: { a: true, b: true },
      players: {
        a: { n: 'An', seat: 0, j: 10, ready: true, hb: 1000 },
        b: { n: 'Bình', seat: 1, j: 20, ready: true, hb: 1000 },
      },
    });
    assert.equal(derivePhase(mDead, 46000 + 2000 + 15000 + 1), 'stale');

    // Lobby quá 5 phút hoặc không còn ai sống → stale
    const mLobby = makeMatch({
      phase: 'lobby',
      createdAt: 0,
      players: { a: { n: 'An', seat: 0, j: 10, ready: false, hb: 300001 } },
    });
    assert.equal(derivePhase(mLobby, 300000), 'lobby');
    assert.equal(derivePhase(mLobby, 300001), 'stale');
    assert.equal(derivePhase(makeMatch({ phase: 'lobby', createdAt: 0, players: {} }), 1000), 'stale');

    assert.equal(derivePhase(makeMatch({ phase: 'result' }), 999999), 'result');
    assert.equal(derivePhase(makeMatch({ phase: 'cancelled' }), 999999), 'cancelled');
    assert.equal(derivePhase(null, 1000), 'stale');
  });

  test('Ca 2 & Ca 3: freshPlayers loại người treo (> 15 s) hoặc đã left, sắp theo j/uid; matchHost bầu đúng chủ mới', async () => {
    const { freshPlayers, matchHost } = await loadMatchMachine();
    const now = 20000;
    const m = makeMatch({
      host: 'staleHost',
      players: {
        staleHost: { n: 'Cũ', seat: 0, j: 1, ready: true, hb: 4999 }, // quá 15000 ms
        leftGuy: { n: 'Rời', seat: 1, j: 2, ready: true, hb: 20000, left: 19000 },
        uZ: { n: 'Z', seat: 2, j: 10, ready: true, hb: 5000 }, // đúng biên 15000 ms → còn sống
        uB: { n: 'B', seat: 3, j: 5, ready: true, hb: 19500 },
        uA: { n: 'A', seat: 4, j: 5, ready: true, hb: 19500 }, // hòa j=5 với uB → uA trước uB
      },
    });

    assert.deepEqual(freshPlayers(m, now), ['uA', 'uB', 'uZ']);
    assert.equal(matchHost(m, now), 'uA', 'host cũ treo phải chuyển cho người j nhỏ nhất (tie-break uid)');

    // Host còn sống thì giữ nguyên host dù j lớn hơn
    const keepHost = makeMatch({
      host: 'uZ',
      players: {
        uA: { n: 'A', seat: 0, j: 5, ready: true, hb: now },
        uZ: { n: 'Z', seat: 1, j: 50, ready: true, hb: now },
      },
    });
    assert.equal(matchHost(keepHost, now), 'uZ');

    // Không còn ai sống → null
    assert.equal(matchHost(makeMatch({ players: {} }), now), null);
  });

  test('Ca 4: canJoin chặn countdown/full/duel(2)/stale/already_in và tái sử dụng ghế của người treo', async () => {
    const { canJoin } = await loadMatchMachine();
    const now = 20000;

    // Đã countdown → not_lobby
    assert.deepEqual(
      canJoin(makeMatch({ phase: 'countdown', startAt: 25000, endAt: 70000 }), now, 'c'),
      { ok: false, reason: 'not_lobby' }
    );

    // Đã ở trong sảnh → already_in
    const inLobby = makeMatch({
      createdAt: 10000,
      players: { a: { n: 'A', seat: 0, j: 1, ready: false, hb: now } },
      seats: { 0: 'a' },
    });
    const dup = canJoin(inLobby, now, 'a');
    assert.equal(dup.ok, false);
    assert.equal(dup.reason, 'already_in');

    // Đủ 8 ghế (quiz) → full
    const full8Seats = {};
    const full8Players = {};
    for (let i = 0; i < 8; i += 1) {
      const u = `p${i}`;
      full8Seats[i] = u;
      full8Players[u] = { n: u, seat: i, j: i, ready: false, hb: now };
    }
    assert.equal(canJoin(makeMatch({ createdAt: 10000, seats: full8Seats, players: full8Players }), now, 'p9').reason, 'full');

    // Loại duel đủ 2 ghế → full
    const duel2 = makeMatch({
      type: 'duel',
      createdAt: 10000,
      seats: { 0: 'a', 1: 'b' },
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: false, hb: now },
        b: { n: 'B', seat: 1, j: 2, ready: false, hb: now },
      },
    });
    assert.equal(canJoin(duel2, now, 'c').reason, 'full');

    // Ghế 2 thuộc người treo → cấp lại seat: 2
    const staleSeat2 = makeMatch({
      createdAt: 10000,
      seats: { 0: 'a', 1: 'b', 2: 'ghost', 3: 'd' },
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: false, hb: now },
        b: { n: 'B', seat: 1, j: 2, ready: false, hb: now },
        ghost: { n: 'Ma', seat: 2, j: 3, ready: false, hb: now - 20000 },
        d: { n: 'D', seat: 3, j: 4, ready: false, hb: now },
      },
    });
    assert.deepEqual(canJoin(staleSeat2, now, 'newcomer'), { ok: true, seat: 2 });

    // Sảnh hết hạn → stale
    const expiredLobby = makeMatch({
      createdAt: 0,
      players: { a: { n: 'A', seat: 0, j: 1, ready: false, hb: 400000 } },
      seats: { 0: 'a' },
    });
    assert.equal(canJoin(expiredLobby, 400000, 'b').reason, 'stale');
  });

  test('Ca 5: canStart kiểm host, lobby và chỉ đưa người ready vào roster (cần ≥ minPlayers)', async () => {
    const { canStart } = await loadMatchMachine();
    const now = 5000;

    const m1Ready = makeMatch({
      createdAt: 1000,
      host: 'a',
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: now },
        b: { n: 'B', seat: 1, j: 2, ready: false, hb: now },
        c: { n: 'C', seat: 2, j: 3, ready: false, hb: now },
      },
    });
    assert.equal(canStart(m1Ready, now, 'a').ok, false);
    assert.equal(canStart(m1Ready, now, 'a').reason, 'not_enough_ready');
    assert.equal(canStart(m1Ready, now, 'b').reason, 'not_host');

    const m2Ready = makeMatch({
      createdAt: 1000,
      host: 'a',
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: now },
        b: { n: 'B', seat: 1, j: 2, ready: false, hb: now },
        c: { n: 'C', seat: 2, j: 3, ready: true, hb: now },
      },
    });
    const ok = canStart(m2Ready, now, 'a');
    assert.equal(ok.ok, true);
    assert.deepEqual(ok.roster, ['a', 'c']);

    const started = makeMatch({ phase: 'countdown', startAt: 10000, endAt: 55000 });
    assert.equal(canStart(started, now, 'a').reason, 'not_lobby');
  });

  test('Ca 6: rankScores xếp s giảm → t tăng → uid tăng, thiếu điểm thành s=0/t=durationMs, đồng hạng 1,1,3', async () => {
    const { rankScores } = await loadMatchMachine();

    const r1 = rankScores({ a: { s: 5, t: 30 }, b: { s: 5, t: 20 }, c: { s: 7, t: 44 } }, ['a', 'b', 'c', 'd'], 45000);
    assert.deepEqual(r1, [
      { uid: 'c', r: 1, s: 7, t: 44 },
      { uid: 'b', r: 2, s: 5, t: 20 },
      { uid: 'a', r: 3, s: 5, t: 30 },
      { uid: 'd', r: 4, s: 0, t: 45000 },
    ]);

    // Đồng hạng kiểu thi đấu: cùng s và t → cùng hạng 1, người thứ ba là hạng 3
    const tie = rankScores({ u2: { s: 100, t: 5000 }, u1: { s: 100, t: 5000 }, u3: { s: 50, t: 4000 } }, ['u2', 'u1', 'u3'], 96000);
    assert.deepEqual(tie, [
      { uid: 'u1', r: 1, s: 100, t: 5000 },
      { uid: 'u2', r: 1, s: 100, t: 5000 },
      { uid: 'u3', r: 3, s: 50, t: 4000 },
    ]);
  });

  test('Ca 7: hostDuties ưu tiên takeover → lobby_expired → autostart → cancel countdown → finalize', async () => {
    const { hostDuties, DEFAULT_PLUGIN, LOBBY_MAX_MS, MATCH_GRACE_MS } = await loadMatchMachine();
    const now = 20000;

    // 1. Host cũ treo → người kế tiếp nhận takeover
    const staleHostMatch = makeMatch({
      createdAt: 10000,
      host: 'a',
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: now - 16000 },
        b: { n: 'B', seat: 1, j: 2, ready: true, hb: now },
      },
    });
    assert.deepEqual(hostDuties(staleHostMatch, now, 'b', DEFAULT_PLUGIN), { type: 'takeover' });
    assert.equal(hostDuties(staleHostMatch, now, 'a', DEFAULT_PLUGIN), null, 'host cũ đã treo không được làm việc');

    // 2. Lobby quá 5 phút → cancel lobby_expired
    const expiredAt = LOBBY_MAX_MS + 1;
    const expiredLobby = makeMatch({
      createdAt: 0,
      host: 'a',
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: false, hb: expiredAt },
      },
    });
    assert.deepEqual(hostDuties(expiredLobby, expiredAt, 'a', DEFAULT_PLUGIN), {
      type: 'cancel',
      reason: 'lobby_expired',
    });

    // 3. Lobby 8/8 đều ready → autostart
    const fullSeats = {};
    const fullPlayers = {};
    for (let i = 0; i < 8; i += 1) {
      const u = `u${i}`;
      fullSeats[i] = u;
      fullPlayers[u] = { n: u, seat: i, j: i + 1, ready: true, hb: now };
    }
    const fullReady = makeMatch({ createdAt: now - 1000, host: 'u0', seats: fullSeats, players: fullPlayers });
    const auto = hostDuties(fullReady, now, 'u0', DEFAULT_PLUGIN);
    assert.equal(auto?.type, 'autostart');
    assert.equal(auto.roster.length, 8);

    // 4. Countdown trước startAt nhưng roster sống < minPlayers → cancel not_enough_players
    const cdDrop = makeMatch({
      phase: 'countdown',
      host: 'a',
      startAt: now + 3000,
      endAt: now + 3000 + 96000,
      roster: { a: true, b: true },
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: now },
        b: { n: 'B', seat: 1, j: 2, ready: true, hb: now, left: now - 100 },
      },
    });
    assert.deepEqual(hostDuties(cdDrop, now, 'a', DEFAULT_PLUGIN), {
      type: 'cancel',
      reason: 'not_enough_players',
    });

    // 5. Hết giờ + MATCH_GRACE_MS → finalize với rankScores
    const endAt = 100000;
    const finAt = endAt + MATCH_GRACE_MS;
    const finishing = makeMatch({
      phase: 'countdown',
      host: 'a',
      startAt: 4000,
      endAt,
      roster: { a: true, b: true },
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: finAt },
        b: { n: 'B', seat: 1, j: 2, ready: true, hb: finAt },
      },
      scores: {
        a: { s: 400, t: 12000, d: 0 },
        b: { s: 900, t: 10000, d: 1 },
      },
    });
    const fin = hostDuties(finishing, finAt, 'a', DEFAULT_PLUGIN);
    assert.equal(fin?.type, 'finalize');
    assert.equal(fin.rank[0].uid, 'b');
    assert.equal(fin.rank[0].r, 1);
    assert.equal(fin.rank[1].uid, 'a');
    assert.equal(fin.rank[1].r, 2);

    // 6. Trong playing (now >= startAt) nếu roster sống ≤ 1 → finalize (không cancel)
    const playingSoloLeft = makeMatch({
      phase: 'countdown',
      host: 'a',
      startAt: 4000,
      endAt: 100000,
      roster: { a: true, b: true },
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: 10000 },
        b: { n: 'B', seat: 1, j: 2, ready: true, hb: 10000, left: 9000 },
      },
      scores: {
        a: { s: 200, t: 3000, d: 0 },
        b: { s: 100, t: 2000, d: 0 },
      },
    });
    const finDrop = hostDuties(playingSoloLeft, 10000, 'a', DEFAULT_PLUGIN);
    assert.equal(finDrop?.type, 'finalize');
    assert.equal(finDrop.rank[0].uid, 'a');
  });

  test('Ca 8 & Ca 9: rewardForRank và nextLeaderEntry (bảng xếp hạng chỉ tăng, chống ghi lặp matchId)', async () => {
    const { rewardForRank, nextLeaderEntry, MATCH_REWARDS } = await loadMatchMachine();

    assert.equal(rewardForRank(1, 1), null);
    assert.deepEqual(rewardForRank(1, 4), { coins: 15, exp: 10 });
    assert.deepEqual(rewardForRank(2, 4), { coins: 10, exp: 6 });
    assert.deepEqual(rewardForRank(3, 4), { coins: 6, exp: 4 });
    assert.deepEqual(rewardForRank(5, 8), MATCH_REWARDS.other);

    const e1 = nextLeaderEntry(null, { matchId: 'm1', r: 1, s: 500, name: 'An', now: 1000 });
    assert.deepEqual(e1, { n: 'An', best: 500, wins: 1, plays: 1, last: 'm1', at: 1000 });

    const e2 = nextLeaderEntry(e1, { matchId: 'm2', r: 3, s: 200, name: 'An', now: 2000 });
    assert.deepEqual(e2, { n: 'An', best: 500, wins: 1, plays: 2, last: 'm2', at: 2000 });

    const e3 = nextLeaderEntry(e2, { matchId: 'm3', r: 1, s: 800, name: 'An', now: 3000 });
    assert.deepEqual(e3, { n: 'An', best: 800, wins: 2, plays: 3, last: 'm3', at: 3000 });

    // Gọi lại cùng matchId → null
    assert.equal(nextLeaderEntry(e3, { matchId: 'm3', r: 1, s: 999, name: 'An', now: 4000 }), null);
  });
});

describe('T25 · matchService qua memoryStore (3 client A, B, C)', () => {
  test('Ca 10: loại tắt bị từ chối (type_disabled); A open tạo sảnh ghế 0, B open vào cùng matchId ghế 1; watchLobbies cập nhật', async () => {
    const { MATCH_ID_RE } = await loadMatchMachine();
    const { be, a, b } = makeOnlineTrio();

    await assert.rejects(() => a.matches.open('kp-1', 'unknown_type', { name: 'An' }), /type_disabled/);

    let lobbySnap = null;
    const off = a.matches.watchLobbies('kp-1', (l) => { lobbySnap = l; });
    await be.flush();

    const openedA = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    assert.equal(MATCH_ID_RE.test(openedA.matchId), true, 'matchId phải khớp MATCH_ID_RE (20 ký tự)');
    assert.equal(openedA.seat, 0);
    assert.equal(be.dump('online/lobbies/kp-1/quiz'), openedA.matchId);
    assert.equal(be.dump(`online/matches/${openedA.matchId}/host`), 'uidA');

    const openedB = await b.matches.open('kp-1', 'quiz', { name: 'Bình' });
    assert.equal(openedB.matchId, openedA.matchId, 'B phải vào cùng sảnh thay vì tạo trận mới');
    assert.equal(openedB.seat, 1);

    await be.flush();
    assert.equal(lobbySnap?.quiz?.matchId, openedA.matchId);
    assert.ok(lobbySnap?.quiz?.match?.players?.uidB, 'watchLobbies phải phản ánh B đã vào sảnh');

    off();
  });

  test('Ca 11 & Ca 12: vòng đời lobby → countdown → playing → finishing → result theo thời gian; người đến muộn bị từ chối not_lobby', async () => {
    const { derivePhase, MATCH_COUNTDOWN_MS, MATCH_GRACE_MS, MATCH_TYPES } = await loadMatchMachine();
    const { be, storeA, a, b, c } = makeOnlineTrio();

    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);

    const tStartCall = storeA.now();
    await a.matches.start(matchId);

    const mCd = be.dump(`online/matches/${matchId}`);
    assert.equal(mCd.phase, 'countdown');
    assert.equal(mCd.startAt, tStartCall + MATCH_COUNTDOWN_MS);
    assert.equal(mCd.endAt, mCd.startAt + MATCH_TYPES.quiz.durationMs);
    assert.equal(derivePhase(mCd, storeA.now()), 'countdown');

    // Ca 12: C đến muộn không vào được trận đang countdown
    await assert.rejects(() => c.matches.join(matchId, { name: 'Cúc' }), /not_lobby/);

    // Qua 5 s đếm ngược → playing
    be.advance(MATCH_COUNTDOWN_MS);
    assert.equal(derivePhase(be.dump(`online/matches/${matchId}`), storeA.now()), 'playing');

    await a.matches.submitScore(matchId, { score: 300, time: 1000, done: false });
    await b.matches.submitScore(matchId, { score: 600, time: 1500, done: false });

    // Giữ nhịp tim trong 96 s thi đấu tới đúng endAt → finishing
    for (let step = 0; step < 9; step += 1) {
      be.advance(10000);
      await a.matches.heartbeat(matchId);
      await b.matches.heartbeat(matchId);
    }
    be.advance(6000);
    await a.matches.heartbeat(matchId);
    await b.matches.heartbeat(matchId);
    assert.equal(derivePhase(be.dump(`online/matches/${matchId}`), storeA.now()), 'finishing');

    // Sau MATCH_GRACE_MS (2 s) → chủ trận chốt kết quả
    be.advance(MATCH_GRACE_MS);
    const action = await a.matches.runHostDuties(be.dump(`online/matches/${matchId}`), 'uidA');
    assert.equal(action, 'finalize');

    const finalMatch = be.dump(`online/matches/${matchId}`);
    assert.equal(finalMatch.phase, 'result');
    assert.equal(finalMatch.result.by, 'uidA');
    assert.equal(finalMatch.result.rank.uidB.r, 1);
    assert.equal(finalMatch.result.rank.uidA.r, 2);
  });

  test('Ca 13: B disconnect trong countdown (players/uidB/left được set) trước startAt → chủ trận hủy not_enough_players', async () => {
    const { be, storeB, a, b } = makeOnlineTrio();

    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    const offA = a.matches.watchMatch(matchId, () => {});
    const offB = b.matches.watchMatch(matchId, () => {});
    await be.flush();

    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    await a.matches.start(matchId);
    await be.flush();

    // B mất kết nối trước startAt
    be.advance(1000);
    await storeB.disconnect();
    await be.flush();

    assert.equal(
      typeof be.dump(`online/matches/${matchId}/players/uidB/left`),
      'number',
      'khi mất kết nối trong countdown phải set players/uidB/left'
    );

    const action = await a.matches.runHostDuties(be.dump(`online/matches/${matchId}`), 'uidA');
    assert.equal(action, 'cancel');
    assert.equal(be.dump(`online/matches/${matchId}/phase`), 'cancelled');
    assert.equal(be.dump(`online/matches/${matchId}/cancelReason`), 'not_enough_players');

    offA();
    offB();
  });

  test('Ca 14: chủ trận A rời giữa chừng → B takeover sau 15 s rồi chốt kết quả (result.by === uidB)', async () => {
    const { MATCH_COUNTDOWN_MS, MATCH_GRACE_MS, MATCH_STALE_MS, MATCH_TYPES } = await loadMatchMachine();
    const { be, storeA, a, b, c } = makeOnlineTrio();

    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await c.matches.join(matchId, { name: 'Cúc' });
    const offA = a.matches.watchMatch(matchId, () => {});
    const offB = b.matches.watchMatch(matchId, () => {});
    const offC = c.matches.watchMatch(matchId, () => {});
    await be.flush();

    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    await c.matches.setReady(matchId, true);
    await a.matches.start(matchId);
    await be.flush();

    // Vào playing
    be.advance(MATCH_COUNTDOWN_MS);
    await a.matches.submitScore(matchId, { score: 300, time: 1000, done: false });
    await b.matches.submitScore(matchId, { score: 500, time: 2000, done: false });
    await c.matches.submitScore(matchId, { score: 400, time: 3000, done: false });

    // Host A disconnect giữa trận
    await storeA.disconnect();
    await be.flush();

    // Quá MATCH_STALE_MS (15001 ms) trong khi B và C vẫn giữ nhịp tim
    be.advance(10000);
    await b.matches.heartbeat(matchId);
    await c.matches.heartbeat(matchId);
    be.advance(MATCH_STALE_MS - 10000 + 1);
    await b.matches.heartbeat(matchId);
    await c.matches.heartbeat(matchId);

    const actTakeover = await b.matches.runHostDuties(be.dump(`online/matches/${matchId}`), 'uidB');
    assert.equal(actTakeover, 'takeover');
    assert.equal(be.dump(`online/matches/${matchId}/host`), 'uidB');

    // Đi tiếp tới endAt + MATCH_GRACE_MS (giữ nhịp tim B, C)
    const elapsed = 10000 + (MATCH_STALE_MS - 10000 + 1);
    let left = MATCH_TYPES.quiz.durationMs + MATCH_GRACE_MS - elapsed;
    while (left > 0) {
      const step = Math.min(10000, left);
      be.advance(step);
      await b.matches.heartbeat(matchId);
      await c.matches.heartbeat(matchId);
      left -= step;
    }

    const actFinalize = await b.matches.runHostDuties(be.dump(`online/matches/${matchId}`), 'uidB');
    assert.equal(actFinalize, 'finalize');
    const res = be.dump(`online/matches/${matchId}/result`);
    assert.equal(res.by, 'uidB');
    assert.equal(res.rank.uidB.r, 1);
    assert.equal(res.rank.uidC.r, 2);
    assert.equal(res.rank.uidA.r, 3);
    assert.equal(res.rank.uidA.s, 300, 'rời giữa trận không được xóa điểm đã ghi của A');

    offA();
    offB();
    offC();
  });

  test('Ca 15: submitScore chặn ngoài roster (not_in_roster), quá giờ (too_late) và không giảm điểm', async () => {
    const { MATCH_COUNTDOWN_MS, MATCH_GRACE_MS, MATCH_TYPES } = await loadMatchMachine();
    const { be, a, b, c } = makeOnlineTrio();

    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await c.matches.join(matchId, { name: 'Cúc' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    // C chưa ready nên không nằm trong roster
    await a.matches.start(matchId);

    be.advance(MATCH_COUNTDOWN_MS);
    await assert.rejects(() => c.matches.submitScore(matchId, { score: 10, time: 1000, done: false }), /not_in_roster/);

    await b.matches.submitScore(matchId, { score: 5, time: 2000, done: false });
    assert.equal(be.dump(`online/matches/${matchId}/scores/uidB/s`), 5);

    // Gửi điểm thấp hơn → bỏ qua không lỗi, điểm vẫn là 5
    await b.matches.submitScore(matchId, { score: 3, time: 3000, done: false });
    assert.equal(be.dump(`online/matches/${matchId}/scores/uidB/s`), 5);

    // Quá endAt + MATCH_GRACE_MS → too_late
    be.advance(MATCH_TYPES.quiz.durationMs + MATCH_GRACE_MS + 1);
    await assert.rejects(() => b.matches.submitScore(matchId, { score: 10, time: 96000, done: true }), /too_late/);
  });

  test('Ca 16, 17, 18: claimReward (chống lặp & giới hạn 10/ngày), updateLeaderboard/topLeaderboard và dọn trận cũ sau 30 s', async () => {
    const { MATCH_COUNTDOWN_MS, MATCH_GRACE_MS, MATCH_RESULT_HOLD_MS, MATCH_TYPES } = await loadMatchMachine();
    const { be, storeA, a, b } = makeOnlineTrio();

    // Helper hoàn thành nhanh 1 trận quiz
    async function finishOneMatch(scoreA, scoreB) {
      const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
      await b.matches.join(matchId, { name: 'Bình' });
      await a.matches.setReady(matchId, true);
      await b.matches.setReady(matchId, true);
      await a.matches.start(matchId);
      be.advance(MATCH_COUNTDOWN_MS);
      await a.matches.submitScore(matchId, { score: scoreA, time: 5000, done: true });
      await b.matches.submitScore(matchId, { score: scoreB, time: 6000, done: true });
      be.advance(1000);
      await a.matches.heartbeat(matchId);
      await b.matches.heartbeat(matchId);
      // Cả 2 đều d === 1 → allDone → finalize ngay
      const act = await a.matches.runHostDuties(be.dump(`online/matches/${matchId}`), 'uidA');
      assert.equal(act, 'finalize');
      return matchId;
    }

    const m1 = await finishOneMatch(800, 1200);

    // Ca 16: claimReward lần 1 có thưởng, lần 2 trả null
    const c1 = await a.matches.claimReward(m1);
    assert.ok(c1, 'claim lần 1 phải trả biên nhận thưởng');
    assert.equal(c1.claimId, `match~${m1}`);
    assert.deepEqual(c1.reward, { coins: 10, exp: 6 }, 'hạng 2 phải nhận 10 Xu, 6 EXP');
    assert.equal(await a.matches.claimReward(m1), null, 'claim lần 2 cùng trận phải trả null');

    // Ca 17: updateLeaderboard lần 1 true, lần 2 false; topLeaderboard sắp best giảm dần
    assert.equal(await a.matches.updateLeaderboard(m1, 'An'), true);
    assert.equal(await a.matches.updateLeaderboard(m1, 'An'), false);
    assert.equal(await b.matches.updateLeaderboard(m1, 'Bình'), true);

    const top = await a.matches.topLeaderboard('quiz', 10);
    assert.equal(top.length, 2);
    assert.equal(top[0].uid, 'uidB');
    assert.equal(top[0].best, 1200);
    assert.equal(top[1].uid, 'uidA');
    assert.equal(top[1].best, 800);

    // Ca 18: Trận result quá 30 s → open tạo trận mới và xóa trận cũ
    be.advance(MATCH_RESULT_HOLD_MS + 1);
    const m2 = await finishOneMatch(900, 500);
    assert.notEqual(m2, m1);
    assert.equal(be.dump(`online/matches/${m1}`), undefined, 'trận cũ hết hạn phải bị xóa khỏi online/matches');

    // Ca 16 (tiếp): đủ 10 claim trong cùng ngày → claim thứ 11 trả null
    const today = dayKey(storeA.now());
    for (let i = 1; i <= 9; i += 1) {
      be.seed(`online/rewardClaims/uidA/match~dummy${String(i).padStart(15, '0')}`, {
        kind: 'match',
        match: `dummy${String(i).padStart(15, '0')}`,
        type: 'quiz',
        rank: 1,
        day: today,
        at: storeA.now(),
      });
    }
    // uidA đã có 1 (m1) + 9 (dummy) = 10 claim trong ngày today → m2 là lần 11 → null
    assert.equal(await a.matches.claimReward(m2), null, 'claim thứ 11 trong cùng ngày phải trả null');

    // Kiểm tra tham số để không dư biến chưa dùng
    assert.ok(MATCH_GRACE_MS > 0 && MATCH_TYPES.quiz.durationMs > 0);
  });

  test('Ca 19: host A leave trong sảnh khi còn B → bàn giao host cho B; B join lại trả ghế cũ', async () => {
    const { be, a, b } = makeOnlineTrio();
    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    const joinedB = await b.matches.join(matchId, { name: 'Bình' });
    assert.equal(joinedB.seat, 1);

    // Đã ở trong → trả ghế cũ
    const rejoinB = await b.matches.join(matchId, { name: 'Bình' });
    assert.equal(rejoinB.seat, 1);

    await a.matches.leave(matchId);
    const m = be.dump(`online/matches/${matchId}`);
    assert.equal(m.host, 'uidB', 'chủ trận A rời sảnh phải bàn giao host cho B');
    assert.equal(m.players?.uidA, undefined);
    assert.equal(m.seats?.['0'], undefined);
  });

  test('Ca 19b: leave khi trận đã bắt đầu (playing) chỉ set players/me/left, giữ nguyên điểm và hủy onDisconnect ghế', async () => {
    const { MATCH_COUNTDOWN_MS } = await loadMatchMachine();
    const { be, storeB, a, b, c } = makeOnlineTrio();
    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await c.matches.join(matchId, { name: 'Cúc' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    await c.matches.setReady(matchId, true);
    await a.matches.start(matchId);
    be.advance(MATCH_COUNTDOWN_MS);

    await b.matches.submitScore(matchId, { score: 420, time: 3000, done: false });
    await b.matches.leave(matchId);
    const leftAt = be.dump(`online/matches/${matchId}/players/uidB/left`);
    assert.equal(typeof leftAt, 'number', 'leave khi đã bắt đầu phải ghi players/uidB/left');

    // Mất kết nối sau khi leave (dù chưa kịp gọi watchMatch/armLeftOnDisconnect) cũng không được xóa ghế hay players/uidB
    be.advance(500);
    await storeB.disconnect();
    await be.flush();

    const m = be.dump(`online/matches/${matchId}`);
    assert.equal(m.seats?.['1'], 'uidB', 'leave trong countdown/playing phải hủy cancelOnDisconnect của seats/{seat}');
    assert.equal(m.players?.uidB?.left, leftAt, 'disconnect sau leave không được xóa players/uidB hay ghi đè left');
    assert.equal(m.scores?.uidB?.s, 420, 'leave khi đã bắt đầu phải giữ nguyên điểm của B');
  });

  test('createMatchService export hoạt động độc lập với deps.rand tất định', async () => {
    const { createMatchService } = await loadMatchService();
    const be = createMemoryBackend();
    const svc = createMatchService(be.client('uidA'), { matchTypesEnabled: ['quiz'] }, { rand: () => 0.5 });
    const res = await svc.open('kp-1', 'quiz', { name: 'An' });
    const m = be.dump(`online/matches/${res.matchId}`);
    assert.equal(m.seed, Math.floor(0.5 * 2 ** 31));
  });
});

describe('T25 · Kiểm tra tĩnh rules, logic thuần, hook & giao diện MatchLobby', () => {
  test('Ca 20: database.rules.json hợp lệ và đủ nhánh lobbies, matches, leaderboards (.indexOn best), rewardClaims match', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const online = json.rules?.online;

    assert.ok(online?.lobbies, 'thiếu nhánh online.lobbies');
    assert.ok(online?.matches?.$match, 'thiếu nhánh online.matches.$match');
    assert.ok(online?.leaderboards?.$type, 'thiếu nhánh online.leaderboards.$type');

    const indexOn = online.leaderboards.$type['.indexOn'];
    assert.ok(Array.isArray(indexOn) && indexOn.includes('best'), 'leaderboards.$type[".indexOn"] phải chứa "best"');

    const seatsWrite = JSON.stringify(online.matches.$match.seats || {});
    assert.ok(seatsWrite.includes('lobby'), 'rules seats phải kiểm phase == lobby');

    const scoresValidate = JSON.stringify(online.matches.$match.scores || {});
    assert.ok(scoresValidate.includes('endAt'), 'rules scores phải kiểm mốc endAt');

    const claimsText = JSON.stringify(online.rewardClaims || {});
    assert.ok(claimsText.includes('match'), 'rules rewardClaims phải hỗ trợ kind == match');
  });

  test('Ca 20b (hồi quy rules Firebase RTDB): nhánh xóa matches/$match không so sánh > trên hb khi chưa kiểm exists() và cho phép xóa trận mồ côi khi host cuối đã rời', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const writeRule = String(json.rules?.online?.matches?.$match?.['.write'] || '');
    const lobbyWriteRule = String(json.rules?.online?.lobbies?.$room?.$type?.['.write'] || '');
    // Trong Firebase RTDB Security Rules, so sánh null > number gây lỗi kiểu và từ chối luôn cả biểu thức !(null > ...).
    // Mọi phép kiểm hb cũ/mất phải kiểm !...exists() || ... < hoặc <= giống lobbies/host/seats/rooms.
    assert.doesNotMatch(
      writeRule,
      /!\s*\(\s*data\.child\([^\n]*?\/hb['"]\)\.val\(\)\s*>/,
      'matches/$match .write không được dùng !(data.child(.../hb).val() > ...) thiếu kiểm !exists() vì sẽ bị từ chối khi host/player đã xóa'
    );

    // Bộ đánh giá biểu thức rules RTDB nghiêm ngặt: mọi phép so sánh thứ tự (<, <=, >, >=) với null đều từ chối (throw) như RTDB thật.
    const makeSnap = (node) => ({
      exists: () => node !== null && node !== undefined,
      val: () => (node === undefined ? null : node),
      child(p) {
        let cur = node;
        for (const seg of String(p).split('/').filter(Boolean)) {
          cur = cur && typeof cur === 'object' ? cur[seg] : undefined;
        }
        return makeSnap(cur);
      },
    });
    const evalRtdbExpr = (expr, env) => {
      // Thay phép gọi .matches(/.../) của RTDB sang RegExp.test và bọc mọi so sánh thứ tự để báo lỗi nếu có null
      const js = expr
        .replace(/([A-Za-z0-9_$.()+'/\s-]+?)\.matches\((\/[^/]+\/)\)/g, '($2.test(String($1)))')
        .replace(/([A-Za-z0-9_$.()+'/\s]+?\.val\(\))\s*(<=|>=|<|>)\s*([^)&|]+)/g, '__cmp($1, "$2", $3)');
      const __cmp = (a, op, b) => {
        if (typeof a !== 'number' || typeof b !== 'number') throw new TypeError(`RTDB null/type compare: ${a} ${op} ${b}`);
        if (op === '<') return a < b;
        if (op === '<=') return a <= b;
        if (op === '>') return a > b;
        return a >= b;
      };
      const fn = new Function('auth', 'now', 'root', 'data', 'newData', '$match', '$room', '$type', '__cmp', `return Boolean(${js});`);
      return fn(env.auth, env.now, env.root, env.data, env.newData, env.$match, env.$room, env.$type, __cmp);
    };

    const matchId = 'AbCdEfGhIjKlMnOpQrSt';
    const now = 1_700_000_001_200;

    // 1. Host A là người cuối cùng rời sảnh (players & seats đã xóa, host vẫn giữ 'uidA') → B mở trận mới & xóa trận mồ côi
    const orphanMatch = { type: 'quiz', room: 'kp-1', host: 'uidA', createdAt: now - 200, phase: 'lobby', phaseAt: now - 200, seed: 42 };
    const rootOrphan = { online: { lobbies: { 'kp-1': { quiz: matchId } }, matches: { [matchId]: orphanMatch } } };
    assert.equal(
      evalRtdbExpr(lobbyWriteRule, {
        auth: { uid: 'uidB' }, now, root: makeSnap(rootOrphan), data: makeSnap(matchId), newData: makeSnap('ZyXwVuTsRqPoNmLkJiHg'),
        $room: 'kp-1', $type: 'quiz',
      }),
      true,
      'lobbies/$room/$type .write phải cho phép B thay con trỏ khi host trận cũ đã rời sảnh'
    );
    assert.equal(
      evalRtdbExpr(writeRule, {
        auth: { uid: 'uidB' }, now, root: makeSnap(rootOrphan), data: makeSnap(orphanMatch), newData: makeSnap(null),
        $match: matchId,
      }),
      true,
      'matches/$match .write phải cho phép xóa trận mồ côi khi host cuối đã rời sảnh (không lỗi null compare)'
    );

    // 2. Trận đang có người sống (hb còn mới) → KHÔNG được xóa
    const activeMatch = {
      ...orphanMatch,
      seats: { 0: 'uidA' },
      players: { uidA: { n: 'An', seat: 0, j: now - 200, ready: false, hb: now - 1000 } },
    };
    assert.equal(
      evalRtdbExpr(writeRule, {
        auth: { uid: 'uidB' }, now, root: makeSnap({ online: { matches: { [matchId]: activeMatch } } }),
        data: makeSnap(activeMatch), newData: makeSnap(null), $match: matchId,
      }),
      false,
      'matches/$match .write phải từ chối xóa trận khi vẫn còn người có hb mới'
    );

    // 3. Mọi người chơi (host + ghế 0, 1) đều treo >= 15 s → được xóa
    const staleMatch = {
      ...orphanMatch,
      seats: { 0: 'uidA', 1: 'uidC' },
      players: {
        uidA: { n: 'An', seat: 0, j: now - 20000, ready: false, hb: now - 16000 },
        uidC: { n: 'Cúc', seat: 1, j: now - 19000, ready: false, hb: now - 15000 },
      },
    };
    assert.equal(
      evalRtdbExpr(writeRule, {
        auth: { uid: 'uidB' }, now, root: makeSnap({ online: { matches: { [matchId]: staleMatch } } }),
        data: makeSnap(staleMatch), newData: makeSnap(null), $match: matchId,
      }),
      true,
      'matches/$match .write phải cho phép xóa trận khi host và mọi ghế đều treo >= 15 s'
    );
  });

  test('Ca 21b (hồi quy useMatch): leave() không bị kéo quay lại sảnh khi mạng trễ và dismiss() thoát được sảnh stale', async () => {
    const { LOBBY_MAX_MS } = await loadMatchMachine();
    const hookState = { hooks: [], idx: 0, effects: [], cleanups: [], renderFn: null, lastRet: null, scheduled: false };
    const sameDeps = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
    const rerender = () => {
      hookState.scheduled = false;
      hookState.idx = 0;
      hookState.effects = [];
      hookState.lastRet = hookState.renderFn();
      for (const e of hookState.effects) {
        if (hookState.cleanups[e.i]) {
          try { hookState.cleanups[e.i](); } catch { /* ignore */ }
        }
        hookState.cleanups[e.i] = e.fn() || null;
      }
    };
    const schedule = () => {
      if (!hookState.scheduled) {
        hookState.scheduled = true;
        queueMicrotask(rerender);
      }
    };
    globalThis.__VV_USEMATCH_REACT__ = {
      useState(init) {
        const i = hookState.idx++;
        if (!(i in hookState.hooks)) hookState.hooks[i] = typeof init === 'function' ? init() : init;
        const set = (v) => {
          const next = typeof v === 'function' ? v(hookState.hooks[i]) : v;
          if (!Object.is(next, hookState.hooks[i])) {
            hookState.hooks[i] = next;
            schedule();
          }
        };
        return [hookState.hooks[i], set];
      },
      useRef(init) {
        const i = hookState.idx++;
        if (!(i in hookState.hooks)) hookState.hooks[i] = { current: init };
        return hookState.hooks[i];
      },
      useMemo(fn, deps) {
        const i = hookState.idx++;
        if (!(i in hookState.hooks) || !sameDeps(hookState.hooks[i].deps, deps)) hookState.hooks[i] = { val: fn(), deps };
        return hookState.hooks[i].val;
      },
      useCallback(fn, deps) {
        const i = hookState.idx++;
        if (!(i in hookState.hooks) || !sameDeps(hookState.hooks[i].deps, deps)) hookState.hooks[i] = { val: fn, deps };
        return hookState.hooks[i].val;
      },
      useEffect(fn, deps) {
        const i = hookState.idx++;
        if (!(i in hookState.hooks) || !deps || !sameDeps(hookState.hooks[i].deps, deps)) {
          hookState.hooks[i] = { deps };
          hookState.effects.push({ i, fn });
        }
      },
    };
    const reg = registerHooks({
      resolve(specifier, ctx, next) {
        if (specifier === 'react' && ctx.parentURL?.includes('useMatchTest=1')) {
          return {
            shortCircuit: true,
            url: 'data:text/javascript,export const {useState,useRef,useMemo,useCallback,useEffect}=globalThis.__VV_USEMATCH_REACT__;',
          };
        }
        return next(specifier, ctx);
      },
    });
    const resetMount = () => {
      for (const c of hookState.cleanups) if (typeof c === 'function') try { c(); } catch { /* ignore */ }
      hookState.hooks = [];
      hookState.cleanups = [];
      hookState.effects = [];
      hookState.scheduled = false;
    };
    try {
      const { useMatch } = await import('../src/online/hooks/useMatch.js?useMatchTest=1');

      // 1. leave() khi mạng có độ trễ 15 ms (giống RTDB thật) phải giữ matchId === null, không tự kéo quay lại sảnh
      const be1 = createMemoryBackend();
      const storeA1 = be1.client('uidA');
      const storeB1 = be1.client('uidB');
      const origUpdate = storeA1.update.bind(storeA1);
      storeA1.update = async (u) => {
        await new Promise((r) => setTimeout(r, 15));
        return origUpdate(u);
      };
      const onlineA1 = createOnline({ store: storeA1, config: { matchTypesEnabled: ['quiz'] } });
      const onlineB1 = createOnline({ store: storeB1, config: { matchTypesEnabled: ['quiz'] } });
      hookState.renderFn = () => useMatch(onlineA1, { roomId: 'kp-1', me: { uid: 'uidA', name: 'An' } });
      rerender();
      await be1.flush();

      const opened = await hookState.lastRet.actions.open('quiz');
      await onlineB1.matches.join(opened.matchId, { name: 'Bình' });
      await be1.flush();
      assert.equal(hookState.lastRet.matchId, opened.matchId);

      await hookState.lastRet.actions.leave();
      await be1.flush();
      await new Promise((r) => setTimeout(r, 30));
      await be1.flush();
      assert.equal(hookState.lastRet.matchId, null, 'sau khi bấm Rời sảnh (actions.leave), matchId phải về null và không bị kéo quay lại sảnh');

      // 1b. Chủ động vào lại trận vừa rời (actions.join) phải gỡ khỏi dismissedRef và vào được bình thường
      await hookState.lastRet.actions.join(opened.matchId);
      await be1.flush();
      assert.equal(hookState.lastRet.matchId, opened.matchId, 'chủ động join lại trận đã rời phải đặt lại matchId thành công');

      resetMount();

      // 2. dismiss() khi sảnh đã quá 5 phút (stale) phải thoát về danh sách trò chơi, không lặp vô hạn
      const be2 = createMemoryBackend();
      const storeA2 = be2.client('uidA');
      const onlineA2 = createOnline({ store: storeA2, config: { matchTypesEnabled: ['quiz'] } });
      hookState.renderFn = () => useMatch(onlineA2, { roomId: 'kp-1', me: { uid: 'uidA', name: 'An' } });
      rerender();
      await be2.flush();

      await hookState.lastRet.actions.open('quiz');
      await be2.flush();
      be2.advance(LOBBY_MAX_MS + 1000);
      rerender();
      await be2.flush();

      hookState.lastRet.actions.dismiss();
      await be2.flush();
      assert.equal(hookState.lastRet.matchId, null, 'actions.dismiss() trên sảnh stale phải trả matchId về null, không tự vào lại');
    } finally {
      resetMount();
      reg?.deregister?.();
      delete globalThis.__VV_USEMATCH_REACT__;
    }
  });

  test('Ca 21: matchMachine.js thuần (không import firebase/react/three); useMatch, MatchLobby, online.css & GameRoute được nối', () => {
    const machinePath = path.join(SRC_DIR, 'online/logic/matchMachine.js');
    const servicePath = path.join(SRC_DIR, 'online/transport/matchService.js');
    const hookPath = path.join(SRC_DIR, 'online/hooks/useMatch.js');
    const lobbyPath = path.join(SRC_DIR, 'components/online/MatchLobby.jsx');

    assert.equal(fs.existsSync(machinePath), true, 'thiếu online/logic/matchMachine.js');
    assert.equal(fs.existsSync(servicePath), true, 'thiếu online/transport/matchService.js');
    assert.equal(fs.existsSync(hookPath), true, 'thiếu online/hooks/useMatch.js');
    assert.equal(fs.existsSync(lobbyPath), true, 'thiếu components/online/MatchLobby.jsx');

    const machineSrc = fs.readFileSync(machinePath, 'utf8');
    assert.doesNotMatch(machineSrc, /from\s+['"](firebase|react|three)/, 'matchMachine.js không được import firebase/react/three');

    const lobbySrc = fs.readFileSync(lobbyPath, 'utf8');
    assert.match(lobbySrc, /export\s+const\s+MATCH_VIEWS\b/, 'MatchLobby.jsx phải export MATCH_VIEWS');

    const cssSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/online.css'), 'utf8');
    assert.match(cssSrc, /\.vv-match\b/, 'online.css phải có style .vv-match');

    const routeSrc = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');
    assert.match(routeSrc, /harbor-match-btn/, 'GameRoute.jsx phải có nút HUD harbor-match-btn');
  });
});
