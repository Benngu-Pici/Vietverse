// T26 — Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng).
// Spec: docs/specs/T26.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RACE_GATES, RACE_SECONDS } from '../src/game/content/boatRace.js';
import { SHOP_ITEM_BY_ID } from '../src/game/content/shopItems.js';
import { canRow } from '../src/game/world/terrain.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadRaceMatch = () => import('../src/online/logic/raceMatch.js');
const loadMatchMachine = () => import('../src/online/logic/matchMachine.js');

/** Tạo điểm trước và sau tâm một cổng dọc theo hướng đi qua cổng. */
function gateSegment(gate, halfSpan = 1.0) {
  return {
    fromX: gate.x - gate.dx * halfSpan,
    fromZ: gate.z - gate.dz * halfSpan,
    toX: gate.x + gate.dx * halfSpan,
    toZ: gate.z + gate.dz * halfSpan,
  };
}

/** Tạo 3 client online dùng memoryStore (T26 bật MATCH_TYPES.race.enabled = true). */
function makeRaceTrio() {
  const be = createMemoryBackend();
  const storeA = be.client('uidA');
  const storeB = be.client('uidB');
  const storeC = be.client('uidC');
  const a = createOnline({ store: storeA });
  const b = createOnline({ store: storeB });
  const c = createOnline({ store: storeC });
  return { be, storeA, storeB, storeC, a, b, c };
}

describe('T26 · Hằng số, lưới xuất phát & mô phỏng headless đua thuyền (online/logic/raceMatch.js)', () => {
  test('Ca 1: hằng số RACE_MATCH_* khớp boatRace.js và MATCH_TYPES.race (enabled = true)', async () => {
    const rm = await loadRaceMatch();
    const mm = await loadMatchMachine();

    assert.equal(rm.RACE_MATCH_GATES, 10);
    assert.equal(rm.RACE_MATCH_GATES, mm.MATCH_TYPES.race.maxScore);
    assert.equal(RACE_SECONDS * 1000, mm.MATCH_TYPES.race.durationMs);
    assert.equal(mm.MATCH_TYPES.race.enabled, true, 'T26 phải bật MATCH_TYPES.race.enabled = true');

    assert.equal(rm.MP_BOAT_SPEED, 2.8);
    assert.equal(rm.RACE_MIN_GATE_MS, 1500);
    assert.equal(rm.GRID_ROW_GAP, 1.6);
    assert.equal(rm.GRID_COL_GAP, 1.3);
    assert.equal(rm.GRID_BACK, 2.0);
  });

  test('Ca 2: gridSlot(0..7) tạo 8 ô khác nhau, cách nhau ≥ 1.2 m, đều canRow = true và nằm sau cổng 0', async () => {
    const { gridSlot } = await loadRaceMatch();
    const g0 = RACE_GATES[0];
    const g1 = RACE_GATES[1];
    const dirX = g1.x - g0.x;
    const dirZ = g1.z - g0.z;

    const slots = [];
    for (let i = 0; i < 8; i += 1) {
      const s = gridSlot(i);
      assert.equal(Number.isFinite(s.x), true, `slot ${i} thiếu x hợp lệ`);
      assert.equal(Number.isFinite(s.z), true, `slot ${i} thiếu z hợp lệ`);
      assert.equal(Number.isFinite(s.facing), true, `slot ${i} thiếu facing hợp lệ`);
      assert.equal(s.row, Math.floor(i / 4), `slot ${i} phải có row = ${Math.floor(i / 4)}`);
      assert.equal(
        canRow(s.x, s.z),
        true,
        `slot ${i} (${s.x.toFixed(2)}, ${s.z.toFixed(2)}) phải nằm trên vùng nước canRow = true`
      );

      const dot = (s.x - g0.x) * dirX + (s.z - g0.z) * dirZ;
      assert.ok(dot < 0, `slot ${i} (${s.x.toFixed(2)}, ${s.z.toFixed(2)}) phải nằm phía sau cổng 0 (dot=${dot.toFixed(2)})`);
      slots.push(s);
    }

    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        const dist = Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z);
        assert.ok(dist >= 1.2, `slot ${i} và slot ${j} quá gần nhau (${dist.toFixed(3)} m < 1.2 m)`);
      }
    }
  });

  test('Ca 3: slotHandicapMs bù xuất phát cho hàng sau (0 → 0 ms, 1 → 571 ms)', async () => {
    const { slotHandicapMs } = await loadRaceMatch();
    assert.equal(slotHandicapMs(0), 0);
    assert.equal(slotHandicapMs(1), 571);
  });

  test('Ca 4 & Ca 5: qua cổng đúng thứ tự tăng gates; sai thứ tự không tính; đi lùi rồi tiến lại không giảm và không đếm lặp', async () => {
    const { createRaceTrack, advanceRace } = await loadRaceMatch();
    const track = createRaceTrack();
    assert.deepEqual(track, { next: 1, gates: 0, t: 0, done: false });

    // Qua cổng 1 đúng thứ tự
    const seg1 = gateSegment(RACE_GATES[1]);
    assert.equal(advanceRace(track, seg1.fromX, seg1.fromZ, seg1.toX, seg1.toZ, 4000, 0), true);
    assert.equal(track.gates, 1);
    assert.equal(track.next, 2);
    assert.equal(track.t, 4000);
    assert.equal(track.done, false);

    // Ca 4: qua cổng 3 khi đang chờ cổng 2 → không tính
    const seg3 = gateSegment(RACE_GATES[3]);
    assert.equal(advanceRace(track, seg3.fromX, seg3.fromZ, seg3.toX, seg3.toZ, 8000, 0), false);
    assert.equal(track.gates, 1);
    assert.equal(track.next, 2);
    assert.equal(track.t, 4000);

    // Ca 5: đi lùi qua cổng 1 rồi tiến lại qua cổng 1 → gates không giảm, không tăng hai lần
    assert.equal(advanceRace(track, seg1.toX, seg1.toZ, seg1.fromX, seg1.fromZ, 9000, 0), false);
    assert.equal(track.gates, 1);
    assert.equal(track.next, 2);
    assert.equal(advanceRace(track, seg1.fromX, seg1.fromZ, seg1.toX, seg1.toZ, 10000, 0), false);
    assert.equal(track.gates, 1);
    assert.equal(track.next, 2);
    assert.equal(track.t, 4000);
  });

  test('Ca 6: mô phỏng headless từng khung hình qua đủ 10 cổng → done = true, bất biến sau done', async () => {
    const { createRaceTrack, advanceRace, raceScore } = await loadRaceMatch();
    const track = createRaceTrack();

    // Trước khi qua cổng nào: time = RACE_SECONDS * 1000
    assert.deepEqual(raceScore(track), { score: 0, time: 45000, done: false });

    // Mô phỏng bước thời gian nhỏ (delta cố định) đi xuyên tâm từng cổng 1..10
    let elapsedMs = 2000;
    const subSteps = 10;
    const dtMs = 50; // 50 ms / khung hình
    let prevGates = 0;

    for (let g = 1; g < RACE_GATES.length; g += 1) {
      const seg = gateSegment(RACE_GATES[g], 1.2);
      let crossedThisGate = 0;
      for (let step = 0; step < subSteps; step += 1) {
        const k0 = step / subSteps;
        const k1 = (step + 1) / subSteps;
        const x0 = seg.fromX + (seg.toX - seg.fromX) * k0;
        const z0 = seg.fromZ + (seg.toZ - seg.fromZ) * k0;
        const x1 = seg.fromX + (seg.toX - seg.fromX) * k1;
        const z1 = seg.fromZ + (seg.toZ - seg.fromZ) * k1;
        elapsedMs += dtMs;
        if (advanceRace(track, x0, z0, x1, z1, elapsedMs, 0)) {
          crossedThisGate += 1;
        }
        // Bất biến: số cổng không bao giờ giảm và không vượt 10
        assert.ok(track.gates >= prevGates && track.gates <= 10);
        prevGates = track.gates;
      }
      assert.equal(crossedThisGate, 1, `cổng ${g} phải được ghi nhận đúng 1 lần`);
      assert.equal(track.gates, g);
      elapsedMs += 2500;
    }

    assert.equal(track.done, true);
    const finalTime = track.t;
    assert.deepEqual(raceScore(track), { score: 10, time: finalTime, done: true });

    // Sau done gọi tiếp không đổi trạng thái
    const seg10 = gateSegment(RACE_GATES[10]);
    assert.equal(advanceRace(track, seg10.fromX, seg10.fromZ, seg10.toX, seg10.toZ, finalTime + 1000, 0), false);
    assert.equal(track.gates, 10);
    assert.equal(track.t, finalTime);
    assert.equal(track.done, true);
  });

  test('Ca 7 & Ca 8: quá giờ (> 45000 ms) không tính cổng; bù xuất phát trừ handicap và kẹp tối thiểu 0', async () => {
    const { createRaceTrack, advanceRace } = await loadRaceMatch();
    const seg1 = gateSegment(RACE_GATES[1]);

    // Ca 7: elapsedMs > 45000 → không đổi
    const lateTrack = createRaceTrack();
    assert.equal(advanceRace(lateTrack, seg1.fromX, seg1.fromZ, seg1.toX, seg1.toZ, 45001, 0), false);
    assert.equal(lateTrack.gates, 0);
    assert.equal(lateTrack.next, 1);

    // Đúng biên 45000 → vẫn tính
    assert.equal(advanceRace(lateTrack, seg1.fromX, seg1.fromZ, seg1.toX, seg1.toZ, 45000, 0), true);
    assert.equal(lateTrack.gates, 1);

    // Ca 8: bù xuất phát
    const t1 = createRaceTrack();
    assert.equal(advanceRace(t1, seg1.fromX, seg1.fromZ, seg1.toX, seg1.toZ, 3000, 571), true);
    assert.equal(t1.t, 2429);

    const t2 = createRaceTrack();
    assert.equal(advanceRace(t2, seg1.fromX, seg1.fromZ, seg1.toX, seg1.toZ, 200, 571), true);
    assert.equal(t2.t, 0, 'thời gian sau trừ handicap không được âm');
  });

  test('Ca 9, Ca 10, Ca 11: effectiveBoatSpeed công bằng, liveStandings/rankScores, raceInputLocked & parseMpRaceQuery', async () => {
    const { effectiveBoatSpeed, liveStandings, raceInputLocked, parseMpRaceQuery } = await loadRaceMatch();
    const { rankScores } = await loadMatchMachine();

    // Ca 9: bỏ Mái Chèo Nhanh trong trận, giữ ngoài trận
    assert.equal(effectiveBoatSpeed({ ownsFastOar: true, fastOarSpeed: 3.6, inMatch: true }), 2.8);
    assert.equal(effectiveBoatSpeed({ ownsFastOar: true, fastOarSpeed: 3.6, inMatch: false }), 3.6);
    assert.equal(effectiveBoatSpeed({ ownsFastOar: false, fastOarSpeed: 3.6, inMatch: false }), 2.8);
    assert.equal(effectiveBoatSpeed({ ownsFastOar: true, fastOarSpeed: SHOP_ITEM_BY_ID['fast-oar'].speed, inMatch: true }), 2.8);
    assert.equal(effectiveBoatSpeed({ ownsFastOar: true, fastOarSpeed: SHOP_ITEM_BY_ID['fast-oar'].speed, inMatch: false }), SHOP_ITEM_BY_ID['fast-oar'].speed);

    // Ca 10: xếp hạng theo số cổng rồi thời gian
    const scores = { a: { s: 10, t: 40000, d: 1 }, b: { s: 10, t: 38000, d: 1 }, c: { s: 7, t: 20000, d: 0 } };
    const ranked = rankScores(scores, ['a', 'b', 'c'], 45000);
    assert.deepEqual(ranked.map((r) => r.uid), ['b', 'a', 'c']);
    assert.deepEqual(ranked.map((r) => r.r), [1, 2, 3]);

    const live = liveStandings({ type: 'race', roster: { a: true, b: true, c: true }, scores });
    assert.deepEqual(live.map((r) => r.uid), ['b', 'a', 'c']);

    // Ca 11: khóa điều khiển & đọc query ?debug&mprace
    assert.equal(raceInputLocked('countdown'), true);
    assert.equal(raceInputLocked('playing'), false);
    assert.equal(raceInputLocked('finishing'), false);
    assert.equal(raceInputLocked(null), false);

    assert.equal(parseMpRaceQuery('?debug&mprace'), true);
    assert.equal(parseMpRaceQuery('?tp=cho-noi&mprace&debug=1'), true);
    assert.equal(parseMpRaceQuery('?mprace'), false, 'chỉ kích hoạt mprace khi có kèm debug');
    assert.equal(parseMpRaceQuery('?debug'), false);
    assert.equal(parseMpRaceQuery(''), false);
  });
});

describe('T26 · Trận đua thuyền 3 người qua matchService (memoryStore)', () => {
  test('Ca 12 & Ca 13: số cổng không giảm khi gửi ngược; hết 45 s + grace host finalize đúng thứ hạng b, a, c', async () => {
    const { MATCH_COUNTDOWN_MS, MATCH_GRACE_MS, MATCH_TYPES } = await loadMatchMachine();
    const { be, a, b, c } = makeRaceTrio();

    const { matchId } = await a.matches.open('kp-1', 'race', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await c.matches.join(matchId, { name: 'Cúc' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    await c.matches.setReady(matchId, true);
    await a.matches.start(matchId);

    be.advance(MATCH_COUNTDOWN_MS);

    // Ca 12: B gửi 3 cổng rồi gửi 2 cổng → điểm vẫn là 3
    await b.matches.submitScore(matchId, { score: 3, time: 9000, done: false });
    await b.matches.submitScore(matchId, { score: 2, time: 10000, done: false });
    assert.equal(be.dump(`online/matches/${matchId}/scores/uidB/s`), 3, 'số cổng không được giảm');

    // Cập nhật điểm cuối: B 10 cổng 38 s, A 10 cổng 40 s, C 7 cổng 20 s
    await c.matches.submitScore(matchId, { score: 7, time: 20000, done: false });
    await b.matches.submitScore(matchId, { score: 10, time: 38000, done: true });
    await a.matches.submitScore(matchId, { score: 10, time: 40000, done: true });

    // Đi tới endAt + MATCH_GRACE_MS, giữ nhịp tim
    let left = MATCH_TYPES.race.durationMs + MATCH_GRACE_MS;
    while (left > 0) {
      const step = Math.min(10000, left);
      be.advance(step);
      await a.matches.heartbeat(matchId);
      await b.matches.heartbeat(matchId);
      await c.matches.heartbeat(matchId);
      left -= step;
    }

    // Ca 13: host finalize → thứ hạng uidB (1), uidA (2), uidC (3)
    const action = await a.matches.runHostDuties(be.dump(`online/matches/${matchId}`), 'uidA');
    assert.equal(action, 'finalize');

    const finalMatch = be.dump(`online/matches/${matchId}`);
    assert.equal(finalMatch.phase, 'result');
    assert.equal(finalMatch.result.rank.uidB.r, 1);
    assert.equal(finalMatch.result.rank.uidA.r, 2);
    assert.equal(finalMatch.result.rank.uidC.r, 3);
  });
});

describe('T26 · Kiểm tra tĩnh rules, logic thuần & nối cảnh 3D', () => {
  test('Ca 14: database.rules.json kiểm RACE_MIN_GATE_MS (1500) cho loại race trên nhánh scores', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const scoresNode = json.rules?.online?.matches?.$match?.scores;
    assert.ok(scoresNode, 'thiếu online.matches.$match.scores');

    const scoresText = JSON.stringify(scoresNode);
    assert.ok(scoresText.includes('1500'), 'rules scores phải kiểm t >= s * 1500');
    assert.ok(scoresText.includes('race'), 'rules scores phải có điều kiện theo loại race');
  });

  test('raceMatch.js thuần (không import firebase/react/three); RaceMatchHud, MatchLobby, Voyage & GameRoute được nối', () => {
    const logicPath = path.join(SRC_DIR, 'online/logic/raceMatch.js');
    const hudPath = path.join(SRC_DIR, 'components/online/RaceMatchHud.jsx');
    const lobbyPath = path.join(SRC_DIR, 'components/online/MatchLobby.jsx');
    const voyagePath = path.join(SRC_DIR, 'game/world/Voyage.jsx');
    const routePath = path.join(SRC_DIR, 'game/GameRoute.jsx');

    assert.equal(fs.existsSync(logicPath), true, 'thiếu online/logic/raceMatch.js');
    assert.equal(fs.existsSync(hudPath), true, 'thiếu components/online/RaceMatchHud.jsx');

    const logicSrc = fs.readFileSync(logicPath, 'utf8');
    assert.doesNotMatch(logicSrc, /from\s+['"](firebase|react|three)/, 'raceMatch.js phải là logic thuần');

    const lobbySrc = fs.readFileSync(lobbyPath, 'utf8');
    assert.match(lobbySrc, /RaceMatchHud/, 'MatchLobby.jsx phải đăng ký RaceMatchHud cho loại race');

    const voyageSrc = fs.readFileSync(voyagePath, 'utf8');
    assert.match(voyageSrc, /\bmpRace\b/, 'Voyage.jsx phải nhận và xử lý prop mpRace');
    assert.match(voyageSrc, /\beffectiveBoatSpeed\b/, 'Voyage.jsx phải dùng effectiveBoatSpeed để công bằng tốc độ');

    const routeSrc = fs.readFileSync(routePath, 'utf8');
    assert.match(routeSrc, /\bmpRace\b/, 'GameRoute.jsx phải dựng và truyền mpRace cho Voyage');
    assert.match(routeSrc, /parseMpRaceQuery|mprace/, 'GameRoute.jsx phải hỗ trợ chế độ kiểm thử ?debug&mprace');
  });
});
