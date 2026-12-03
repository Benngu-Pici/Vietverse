// T35 — Minigame Ghép Thẻ đối kháng 2 người: lật cặp, 6 cặp (3×4) lá thường từ DECK_CARDS
// (loại do-0), lượt 20 s, ván 5 phút, bằng cặp là hòa (docs/specs/T35.md mục 1–6 & mục 8 đã chốt).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DECK_CARDS } from '../src/game/content/deckCards.js';
import { DEFAULT_ONLINE_CONFIG, paths } from '../src/online/config.js';
import { nameKey } from '../src/online/logic/names.js';
import {
  MATCH_COUNTDOWN_MS,
  MATCH_GRACE_MS,
  MATCH_REWARDS,
  MATCH_TYPES,
  rankScores,
} from '../src/online/logic/matchMachine.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createMatchService } from '../src/online/transport/matchService.js';
import { createOnline } from '../src/online/transport/index.js';
import { checkRules } from '../../scripts/check-rules.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadCardDuel = () => import('../src/online/logic/cardDuel.js');

/** Rút danh sách 6 cặp chỉ số [i, j] ứng với cùng một cardId từ layout 12 lá. */
function findPairs(layout) {
  const byId = new Map();
  layout.forEach((id, idx) => {
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(idx);
  });
  return [...byId.values()];
}

/** Rút mọi thẻ <img ...> trong mã nguồn JSX. */
function extractImgTags(src) {
  return src.match(/<img\b[^>]*>/gs) || [];
}

/** Dựng bộ 3 client matchService với plugin duel và rand điều khiển seed. */
function makeDuelClients(plugin, seedValue = 4) {
  const be = createMemoryBackend();
  const storeZ = be.client('uidZ');
  const storeA = be.client('uidA');
  const storeC = be.client('uidC');
  const fixedRand = () => (seedValue + 0.1) / 2 ** 31;
  const svcZ = createMatchService(storeZ, DEFAULT_ONLINE_CONFIG, { plugins: { duel: plugin }, rand: fixedRand });
  const svcA = createMatchService(storeA, DEFAULT_ONLINE_CONFIG, { plugins: { duel: plugin }, rand: fixedRand });
  const svcC = createMatchService(storeC, DEFAULT_ONLINE_CONFIG, { plugins: { duel: plugin }, rand: fixedRand });
  return { be, storeZ, storeA, storeC, svcZ, svcA, svcC };
}

describe('T35 · Hằng số & logic thuần Ghép Thẻ Đối Kháng (online/logic/cardDuel.js)', () => {
  test('Ca 1: hằng số DUEL_* & MATCH_TYPES.duel khớp mục 8 đã chốt (6 cặp / 12 lá / 20 s / 5 phút / 2 người / bật)', async () => {
    const cd = await loadCardDuel();

    assert.equal(cd.DUEL_PAIRS, 6, 'Mục 8 Q2: 6 cặp (lưới 3×4)');
    assert.equal(cd.DUEL_CARDS, 12, 'DUEL_CARDS phải bằng DUEL_PAIRS * 2 = 12');
    assert.equal(cd.DUEL_TURN_MS, 20000, 'Mục 8 Q3: mỗi lượt tối đa 20 s');
    assert.equal(cd.DUEL_REVEAL_MS, 1200, 'thời gian lộ 2 lá sau nước đi là 1200 ms');

    assert.equal(MATCH_TYPES.duel.enabled, true, 'T35 phải bật MATCH_TYPES.duel.enabled = true');
    assert.equal(MATCH_TYPES.duel.minPlayers, 2);
    assert.equal(MATCH_TYPES.duel.maxPlayers, 2, 'Mục 8 Q3: chỉ 2 người một bàn');
    assert.equal(MATCH_TYPES.duel.durationMs, 300000, 'Mục 8 Q3: cả ván 5 phút');
    assert.equal(MATCH_TYPES.duel.maxScore, cd.DUEL_PAIRS, 'MATCH_TYPES.duel.maxScore phải khớp DUEL_PAIRS (6)');
  });

  test('Ca 2: buildDuelLayout tất định theo seed, 12 lá (6 cặp), đều lá thường khác tên, luôn loại do-0', async () => {
    const { buildDuelLayout, DUEL_CARDS, DUEL_PAIRS } = await loadCardDuel();
    const cardById = new Map(DECK_CARDS.map((c) => [c.id, c]));

    // Tất định theo seed
    const layA = buildDuelLayout(7, DECK_CARDS);
    const layB = buildDuelLayout(7, DECK_CARDS);
    assert.deepEqual(layA, layB, 'cùng seed phải sinh cùng bố cục 12 lá');

    const layOther = buildDuelLayout(99, DECK_CARDS);
    assert.notDeepEqual(layA, layOther, 'seed khác phải sinh bố cục khác');

    // Quét 100 seed để bảo đảm bất biến và loại trừ tuyệt đối do-0 (Nhà tù Côn Đảo)
    for (let s = 1; s <= 100; s += 1) {
      const layout = buildDuelLayout(s * 7919, DECK_CARDS);
      assert.equal(layout.length, DUEL_CARDS, `seed ${s}: phải đủ 12 vị trí`);

      const counts = new Map();
      for (const id of layout) {
        assert.notEqual(id, 'do-0', `seed ${s}: phải loại do-0 (Nhà tù Côn Đảo) khỏi trò đối kháng`);
        counts.set(id, (counts.get(id) || 0) + 1);
      }
      assert.equal(counts.size, DUEL_PAIRS, `seed ${s}: phải có đúng 6 cardId khác nhau`);
      for (const [id, cnt] of counts.entries()) {
        assert.equal(cnt, 2, `seed ${s}: lá ${id} phải xuất hiện đúng 2 lần`);
        const card = cardById.get(id);
        assert.ok(card, `seed ${s}: ${id} phải tồn tại trong DECK_CARDS`);
        assert.equal(card.type, 'thuong', `seed ${s}: lá ${id} phải có type === 'thuong'`);
      }
      const uniqueNames = new Set([...counts.keys()].map((id) => nameKey(cardById.get(id).name)));
      assert.equal(uniqueNames.size, DUEL_PAIRS, `seed ${s}: 6 cặp phải có 6 tên khác nhau`);
    }

    // Lọc bỏ lá không phải 'thuong', loại do-0 và bỏ trùng tên (giữ lá đầu)
    const synthetic = [
      { id: 'do-0', name: 'Nhà tù Côn Đảo', type: 'thuong' },
      { id: 'p-1', name: 'Lá Phép', type: 'phep' },
      { id: 'db-1', name: 'Lá Đặc Biệt', type: 'dac_biet' },
      { id: 'c1', name: 'Hồ Gươm', type: 'thuong' },
      { id: 'c1-dup', name: 'hồ   gươm', type: 'thuong' },
      { id: 'c2', name: 'Chùa Một Cột', type: 'thuong' },
      { id: 'c3', name: 'Vịnh Hạ Long', type: 'thuong' },
      { id: 'c4', name: 'Phố Cổ Hội An', type: 'thuong' },
      { id: 'c5', name: 'Cố Đô Huế', type: 'thuong' },
      { id: 'c6', name: 'Chợ Bến Thành', type: 'thuong' },
    ];
    const synLayout = buildDuelLayout(42, synthetic);
    assert.equal(synLayout.length, 12);
    assert.equal(synLayout.includes('do-0'), false);
    assert.equal(synLayout.includes('p-1'), false);
    assert.equal(synLayout.includes('db-1'), false);
    assert.equal(synLayout.includes('c1-dup'), false, 'phải bỏ lá trùng tên, giữ lá đầu c1');
    assert.equal(synLayout.includes('c1'), true);
  });

  test('Ca 3: firstTurn chọn người có j nhỏ hơn khi seed chẵn, người kia khi seed lẻ', async () => {
    const { firstTurn } = await loadCardDuel();

    assert.equal(firstTurn(['a', 'b'], 4), 'a');
    assert.equal(firstTurn(['a', 'b'], 5), 'b');
    assert.equal(firstTurn(['a', 'b'], 0), 'a');
    assert.equal(firstTurn(['u1', 'u2'], 2147483646), 'u1');
    assert.equal(firstTurn(['u1', 'u2'], 2147483647), 'u2');
  });

  test('Ca 4: replayDuel — lật trúng được lượt tiếp, lật trượt đổi lượt, bỏ qua nước không hợp lệ', async () => {
    const { buildDuelLayout, replayDuel } = await loadCardDuel();
    const seed = 4; // chẵn → 'a' đi trước
    const startAt = 1_700_000_000_000;
    const layout = buildDuelLayout(seed, DECK_CARDS);
    const pairs = findPairs(layout);
    const [p0a, p0b] = pairs[0];
    const [mA] = pairs[1];
    const [mB] = pairs[2];

    // Trạng thái đầu (0 nước)
    const init = replayDuel(layout, [], ['a', 'b'], seed, startAt);
    assert.equal(init.turn, 'a');
    assert.equal(init.n, 0);
    assert.deepEqual(init.matched, {});
    assert.deepEqual(init.pairs, { a: 0, b: 0 });
    assert.equal(init.done, false);
    assert.equal(init.last, null);
    assert.equal(init.lastHit, false);
    assert.equal(init.turnSince, startAt);

    // Nước 0: 'a' lật trúng cặp → giữ lượt
    const mv0 = { n: 0, by: 'a', a: p0a, b: p0b, at: startAt + 1000 };
    const st1 = replayDuel(layout, [mv0], ['a', 'b'], seed, startAt);
    assert.equal(st1.pairs.a, 1);
    assert.equal(st1.pairs.b, 0);
    assert.equal(st1.matched[p0a], 'a');
    assert.equal(st1.matched[p0b], 'a');
    assert.equal(st1.turn, 'a', 'lật trúng phải được đi tiếp');
    assert.equal(st1.n, 1);
    assert.equal(st1.lastHit, true);
    assert.equal(st1.turnSince, startAt + 1000);
    assert.equal(st1.done, false);

    // Chèn nước không hợp lệ (sai lượt 'b' ở n=1) rồi mới đến nước hợp lệ của 'a' lật trượt
    const badMove = { n: 1, by: 'b', a: mA, b: mB, at: startAt + 1500 };
    const mv1Miss = { n: 1, by: 'a', a: mA, b: mB, at: startAt + 3000 };
    const st2 = replayDuel(layout, [mv0, badMove, mv1Miss], ['a', 'b'], seed, startAt);
    assert.equal(st2.pairs.a, 1);
    assert.equal(st2.pairs.b, 0);
    assert.equal(st2.turn, 'b', 'lật trượt phải đổi lượt sang b (và nước xấu bị bỏ qua)');
    assert.equal(st2.n, 2);
    assert.equal(st2.lastHit, false);
    assert.equal(st2.turnSince, startAt + 3000);
    assert.deepEqual(st2.last, mv1Miss);
  });

  test('Ca 5: validateMove kiểm đủ lỗi (not_your_turn, stale_index, out_of_range ≥12, same_card, already_matched, too_early_pass, pass ≥20 s, game_over)', async () => {
    const { buildDuelLayout, replayDuel, validateMove, DUEL_TURN_MS } = await loadCardDuel();
    const seed = 4;
    const startAt = 1_700_000_000_000;
    const layout = buildDuelLayout(seed, DECK_CARDS);
    const pairs = findPairs(layout);
    const [p0a, p0b] = pairs[0];
    const [p1a, p1b] = pairs[1];

    // Sau 1 cặp đã ăn bởi 'a', st.n = 1, st.turn = 'a', st.turnSince = startAt + 2000
    const st = replayDuel(layout, [{ n: 0, by: 'a', a: p0a, b: p0b, at: startAt + 2000 }], ['a', 'b'], seed, startAt);
    const nowOk = startAt + 5000;

    // Sai người đi lượt thường
    assert.deepEqual(validateMove(st, { n: 1, by: 'b', a: p1a, b: p1b, at: nowOk }, nowOk), {
      ok: false,
      reason: 'not_your_turn',
    });

    // Chỉ số n cũ hoặc nhảy cóc
    assert.deepEqual(validateMove(st, { n: 0, by: 'a', a: p1a, b: p1b, at: nowOk }, nowOk), {
      ok: false,
      reason: 'stale_index',
    });
    assert.deepEqual(validateMove(st, { n: 2, by: 'a', a: p1a, b: p1b, at: nowOk }, nowOk), {
      ok: false,
      reason: 'stale_index',
    });

    // Ngoài phạm vi 0..11 (kiểm chặt mốc 12 và 15 của bàn 3×4 theo Mục 8)
    for (const bad of [{ a: -1, b: p1b }, { a: 12, b: p1b }, { a: p1a, b: 15 }, { a: 1.5, b: p1b }]) {
      assert.deepEqual(validateMove(st, { n: 1, by: 'a', ...bad, at: nowOk }, nowOk), {
        ok: false,
        reason: 'out_of_range',
      });
    }

    // Trùng lá a === b
    assert.deepEqual(validateMove(st, { n: 1, by: 'a', a: p1a, b: p1a, at: nowOk }, nowOk), {
      ok: false,
      reason: 'same_card',
    });

    // Lá đã ăn
    assert.deepEqual(validateMove(st, { n: 1, by: 'a', a: p0a, b: p1b, at: nowOk }, nowOk), {
      ok: false,
      reason: 'already_matched',
    });

    // Pass trước 20 s → too_early_pass
    assert.deepEqual(
      validateMove(st, { n: 1, by: 'b', pass: true, at: st.turnSince + DUEL_TURN_MS - 1 }, st.turnSince + DUEL_TURN_MS - 1),
      { ok: false, reason: 'too_early_pass' }
    );

    // Người đang có lượt tự pass → bị từ chối (not_your_turn)
    const after20s = st.turnSince + DUEL_TURN_MS;
    assert.equal(validateMove(st, { n: 1, by: 'a', pass: true, at: after20s }, after20s).ok, false);

    // Đối thủ pass đúng/sau 20 s → ok và replayDuel chuyển lượt sang 'b'
    assert.deepEqual(validateMove(st, { n: 1, by: 'b', pass: true, at: after20s }, after20s), { ok: true });
    const afterPass = replayDuel(
      layout,
      [
        { n: 0, by: 'a', a: p0a, b: p0b, at: startAt + 2000 },
        { n: 1, by: 'b', pass: true, at: after20s },
      ],
      ['a', 'b'],
      seed,
      startAt
    );
    assert.equal(afterPass.turn, 'b', 'pass hợp lệ phải chuyển lượt sang người pass');
    assert.equal(afterPass.n, 2);
    assert.equal(afterPass.turnSince, after20s);
    assert.equal(afterPass.lastHit, false);

    // Hết 6 cặp → game_over
    const all6Moves = pairs.map(([a, b], i) => ({ n: i, by: 'a', a, b, at: startAt + (i + 1) * 1000 }));
    const finished = replayDuel(layout, all6Moves, ['a', 'b'], seed, startAt);
    assert.equal(finished.done, true);
    assert.deepEqual(validateMove(finished, { n: 6, by: 'a', a: 0, b: 1, at: startAt + 9000 }, startAt + 9000), {
      ok: false,
      reason: 'game_over',
    });
  });

  test('Ca 6: ăn đủ 6 cặp → done:true, createDuelPlugin.allDone === true và scoresOf/rankScores đúng', async () => {
    const { buildDuelLayout, replayDuel, createDuelPlugin } = await loadCardDuel();
    const seed = 10; // chẵn → 'a' đi trước
    const startAt = 1_700_000_000_000;
    const layout = buildDuelLayout(seed, DECK_CARDS);
    const pairs = findPairs(layout);

    // 'a' ăn 4 cặp, trượt 1 lần, 'b' ăn 2 cặp cuối
    const moves = [
      { n: 0, by: 'a', a: pairs[0][0], b: pairs[0][1], at: startAt + 1000 },
      { n: 1, by: 'a', a: pairs[1][0], b: pairs[1][1], at: startAt + 2000 },
      { n: 2, by: 'a', a: pairs[2][0], b: pairs[2][1], at: startAt + 3000 },
      { n: 3, by: 'a', a: pairs[3][0], b: pairs[3][1], at: startAt + 4000 },
      { n: 4, by: 'a', a: pairs[4][0], b: pairs[5][0], at: startAt + 5000 }, // trượt → sang 'b'
      { n: 5, by: 'b', a: pairs[4][0], b: pairs[4][1], at: startAt + 6000 },
      { n: 6, by: 'b', a: pairs[5][0], b: pairs[5][1], at: startAt + 7000 },
    ];

    const plugin = createDuelPlugin(DECK_CARDS);
    const makeMatchObj = (mvList) => ({
      type: 'duel',
      seed,
      startAt,
      endAt: startAt + MATCH_TYPES.duel.durationMs,
      roster: { a: true, b: true },
      players: { a: { j: startAt - 2000 }, b: { j: startAt - 1000 } },
      duel: { moves: Object.fromEntries(mvList.map((m) => [String(m.n), m])) },
    });

    // Mới 5 cặp → chưa xong
    const midMatch = makeMatchObj(moves.slice(0, 6));
    assert.equal(plugin.allDone(midMatch, startAt + 6500), false);
    const midScores = plugin.scoresOf(midMatch, startAt + 6500);
    assert.equal(midScores.a.s, 4);
    assert.equal(midScores.b.s, 1);
    assert.equal(midScores.a.d, 0);

    // Đủ 6 cặp → xong
    const st = replayDuel(layout, moves, ['a', 'b'], seed, startAt);
    assert.equal(st.done, true);
    assert.deepEqual(st.pairs, { a: 4, b: 2 });

    const doneMatch = makeMatchObj(moves);
    assert.equal(plugin.allDone(doneMatch, startAt + 7500), true);
    const scores = plugin.scoresOf(doneMatch, startAt + 7500);
    assert.equal(scores.a.s, 4);
    assert.equal(scores.b.s, 2);
    assert.equal(scores.a.d, 1);
    assert.equal(scores.b.d, 1);

    const ranked = rankScores(scores, ['a', 'b'], MATCH_TYPES.duel.durationMs);
    assert.equal(ranked[0].uid, 'a');
    assert.equal(ranked[0].r, 1);
    assert.equal(ranked[1].uid, 'b');
    assert.equal(ranked[1].r, 2);
  });

  test('Ca 7 (Mục 8 Q4): hòa số cặp (3–3 hoặc 2–2 hết giờ) → CẢ HAI hạng 1 dù ăn cặp cuối khác thời gian', async () => {
    const { buildDuelLayout, createDuelPlugin } = await loadCardDuel();
    const seed = 12; // chẵn → 'a' đi trước
    const startAt = 1_700_000_000_000;
    const layout = buildDuelLayout(seed, DECK_CARDS);
    const pairs = findPairs(layout);
    const plugin = createDuelPlugin(DECK_CARDS);

    // 'a' ăn 3 cặp trong 3 s đầu; trượt ở 4 s; 'b' ăn 3 cặp cuối ở 30 s–45 s (muộn hơn 42 s)
    const tieMoves = [
      { n: 0, by: 'a', a: pairs[0][0], b: pairs[0][1], at: startAt + 1000 },
      { n: 1, by: 'a', a: pairs[1][0], b: pairs[1][1], at: startAt + 2000 },
      { n: 2, by: 'a', a: pairs[2][0], b: pairs[2][1], at: startAt + 3000 },
      { n: 3, by: 'a', a: pairs[3][0], b: pairs[4][0], at: startAt + 4000 },
      { n: 4, by: 'b', a: pairs[3][0], b: pairs[3][1], at: startAt + 30000 },
      { n: 5, by: 'b', a: pairs[4][0], b: pairs[4][1], at: startAt + 38000 },
      { n: 6, by: 'b', a: pairs[5][0], b: pairs[5][1], at: startAt + 45000 },
    ];
    const match33 = {
      type: 'duel',
      seed,
      startAt,
      endAt: startAt + MATCH_TYPES.duel.durationMs,
      roster: { a: true, b: true },
      players: { a: { j: startAt - 2000 }, b: { j: startAt - 1000 } },
      duel: { moves: Object.fromEntries(tieMoves.map((m) => [String(m.n), m])) },
    };

    const scores33 = plugin.scoresOf(match33, startAt + 46000);
    assert.equal(scores33.a.s, 3);
    assert.equal(scores33.b.s, 3);
    const ranked33 = rankScores(scores33, ['a', 'b'], MATCH_TYPES.duel.durationMs);
    assert.equal(ranked33[0].r, 1, '3–3 hòa: người 1 phải hạng 1');
    assert.equal(ranked33[1].r, 1, '3–3 hòa: người 2 cũng phải hạng 1 (không so thời gian)');

    // Hòa giữa chừng (2–2) khi hết 5 phút
    const moves22 = [
      { n: 0, by: 'a', a: pairs[0][0], b: pairs[0][1], at: startAt + 1000 },
      { n: 1, by: 'a', a: pairs[1][0], b: pairs[1][1], at: startAt + 2000 },
      { n: 2, by: 'a', a: pairs[2][0], b: pairs[3][0], at: startAt + 3000 },
      { n: 3, by: 'b', a: pairs[2][0], b: pairs[2][1], at: startAt + 60000 },
      { n: 4, by: 'b', a: pairs[3][0], b: pairs[3][1], at: startAt + 120000 },
    ];
    const match22 = {
      ...match33,
      duel: { moves: Object.fromEntries(moves22.map((m) => [String(m.n), m])) },
    };
    const ranked22 = rankScores(plugin.scoresOf(match22, startAt + MATCH_TYPES.duel.durationMs), ['a', 'b'], MATCH_TYPES.duel.durationMs);
    assert.equal(ranked22[0].r, 1);
    assert.equal(ranked22[1].r, 1, '2–2 hết giờ cũng phải hòa (cả hai hạng 1)');
  });
});

describe('T35 · matchService.submitDuelMove & vòng đời trận duel (memoryStore)', () => {
  test('Ca 8: mở sảnh duel (tối đa 2 người), đi đúng thứ tự theo j (không theo alphabet), hết 6 cặp → host finalize & thưởng', async () => {
    const { buildDuelLayout, createDuelPlugin } = await loadCardDuel();
    const plugin = createDuelPlugin(DECK_CARDS);
    // seed = 4 (chẵn) → người có j nhỏ hơn ('uidZ') phải đi trước dù 'uidA' < 'uidZ' về alphabet
    const { be, svcZ, svcA, svcC } = makeDuelClients(plugin, 4);

    const { matchId, seat: seatZ } = await svcZ.open('kp-1', 'duel', { name: 'Zed' });
    assert.equal(seatZ, 0);
    be.advance(100);
    const { seat: seatA } = await svcA.open('kp-1', 'duel', { name: 'An' });
    assert.equal(seatA, 1);

    // Người thứ 3 bị từ chối full (chỉ 2 người một bàn)
    await assert.rejects(() => svcC.join(matchId, { name: 'Chi' }), /full/);

    await svcZ.setReady(matchId, true);
    await svcA.setReady(matchId, true);
    await svcZ.start(matchId);
    be.advance(MATCH_COUNTDOWN_MS);

    const m0 = be.dump(paths.match(matchId));
    assert.equal(m0.seed, 4);
    const layout = buildDuelLayout(m0.seed, DECK_CARDS);
    const pairs = findPairs(layout);

    // 'uidA' đi trước khi đang lượt 'uidZ' → not_your_turn
    await assert.rejects(() => svcA.submitDuelMove(matchId, { a: pairs[0][0], b: pairs[0][1] }), /not_your_turn/);

    // 'uidZ' ăn 4 cặp, trượt 1 lần, 'uidA' ăn 2 cặp cuối
    for (let i = 0; i < 4; i += 1) {
      be.advance(1000);
      await svcZ.submitDuelMove(matchId, { a: pairs[i][0], b: pairs[i][1] });
    }
    be.advance(1000);
    await svcZ.submitDuelMove(matchId, { a: pairs[4][0], b: pairs[5][0] }); // trượt → sang uidA

    const turnMid = be.dump(paths.match(matchId, 'duel/turn'));
    assert.equal(turnMid.uid, 'uidA', 'sau khi uidZ trượt, duel/turn.uid phải chuyển sang uidA');
    assert.equal(turnMid.n, 5);

    be.advance(1000);
    await svcA.submitDuelMove(matchId, { a: pairs[4][0], b: pairs[4][1] });
    be.advance(1000);
    await svcA.submitDuelMove(matchId, { a: pairs[5][0], b: pairs[5][1] });

    const snapDone = be.dump(paths.match(matchId));
    assert.equal(plugin.allDone(snapDone, be.client('uidZ').now()), true);

    const act = await svcZ.runHostDuties(snapDone, 'uidZ', plugin);
    assert.equal(act, 'finalize');

    const finalMatch = be.dump(paths.match(matchId));
    assert.equal(finalMatch.phase, 'result');
    assert.equal(finalMatch.result.rank.uidZ.r, 1);
    assert.equal(finalMatch.result.rank.uidZ.s, 4);
    assert.equal(finalMatch.result.rank.uidA.r, 2);
    assert.equal(finalMatch.result.rank.uidA.s, 2);

    const rewardZ = await svcZ.claimReward(matchId);
    const rewardA = await svcA.claimReward(matchId);
    assert.deepEqual(rewardZ?.reward, MATCH_REWARDS[1]);
    assert.deepEqual(rewardA?.reward, MATCH_REWARDS[2]);
    assert.equal(await svcZ.updateLeaderboard(matchId, 'Zed'), true);
    const lb = await svcZ.topLeaderboard('duel', 5);
    assert.equal(lb[0]?.uid, 'uidZ');
    assert.equal(lb[0]?.best, 4);
  });

  test('Ca 9: hòa 3–3 qua memoryStore → cả hai hạng 1 và cùng nhận thưởng hạng 1 (cũng kiểm gọi qua createOnline + plugin)', async () => {
    const { buildDuelLayout, createDuelPlugin } = await loadCardDuel();
    const plugin = createDuelPlugin(DECK_CARDS);
    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });

    const { matchId } = await a.matches.open('kp-1', 'duel', { name: 'An' });
    be.advance(100);
    await b.matches.join(matchId, { name: 'Bình' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    await a.matches.start(matchId);
    be.advance(MATCH_COUNTDOWN_MS);

    const m0 = be.dump(paths.match(matchId));
    const layout = buildDuelLayout(m0.seed, DECK_CARDS);
    const pairs = findPairs(layout);
    const first = m0.seed % 2 === 0 ? { uid: 'uidA', cli: a } : { uid: 'uidB', cli: b };
    const second = first.uid === 'uidA' ? { uid: 'uidB', cli: b } : { uid: 'uidA', cli: a };

    // Người 1 ăn 3 cặp nhanh (3 s), rồi trượt; người 2 ăn 3 cặp sau (cách 20 s, giữ heartbeat)
    for (let i = 0; i < 3; i += 1) {
      be.advance(1000);
      await first.cli.matches.submitDuelMove(matchId, { a: pairs[i][0], b: pairs[i][1] }, plugin);
    }
    be.advance(1000);
    await first.cli.matches.submitDuelMove(matchId, { a: pairs[3][0], b: pairs[4][0] }, plugin);

    be.advance(8000);
    await a.matches.heartbeat(matchId);
    await b.matches.heartbeat(matchId);
    be.advance(8000);
    await a.matches.heartbeat(matchId);
    await b.matches.heartbeat(matchId);

    for (let i = 3; i < 6; i += 1) {
      be.advance(1000);
      await second.cli.matches.submitDuelMove(matchId, { a: pairs[i][0], b: pairs[i][1] }, plugin);
    }

    const snap = be.dump(paths.match(matchId));
    assert.equal(await a.matches.runHostDuties(snap, 'uidA', plugin), 'finalize');
    const done = be.dump(paths.match(matchId));
    assert.equal(done.result.rank.uidA.r, 1, 'hòa 3–3: uidA phải hạng 1');
    assert.equal(done.result.rank.uidB.r, 1, 'hòa 3–3: uidB phải hạng 1');
    assert.equal(done.result.rank.uidA.s, 3);
    assert.equal(done.result.rank.uidB.s, 3);

    const rA = await a.matches.claimReward(matchId);
    const rB = await b.matches.claimReward(matchId);
    assert.deepEqual(rA?.reward, MATCH_REWARDS[1], 'hòa: uidA nhận thưởng hạng 1');
    assert.deepEqual(rB?.reward, MATCH_REWARDS[1], 'hòa: uidB cũng nhận thưởng hạng 1');
  });

  test('Ca 10 (Spec Ca 8): A và B cùng ghi nước n = 3 → đúng một bên thành công, bên kia stale_index, chỉ có một moves/3', async () => {
    const { buildDuelLayout, createDuelPlugin, DUEL_TURN_MS } = await loadCardDuel();
    const plugin = createDuelPlugin(DECK_CARDS);
    // seed = 4 (chẵn) → uidZ đi trước
    const { be, svcZ, svcA } = makeDuelClients(plugin, 4);

    const { matchId } = await svcZ.open('kp-1', 'duel', { name: 'Zed' });
    be.advance(100);
    await svcA.join(matchId, { name: 'An' });
    await svcZ.setReady(matchId, true);
    await svcA.setReady(matchId, true);
    await svcZ.start(matchId);
    be.advance(MATCH_COUNTDOWN_MS);

    const m0 = be.dump(paths.match(matchId));
    const layout = buildDuelLayout(m0.seed, DECK_CARDS);
    const pairs = findPairs(layout);

    // Đi 3 nước n = 0, 1, 2 (uidZ ăn 3 cặp → vẫn lượt uidZ tại n = 3)
    for (let i = 0; i < 3; i += 1) {
      be.advance(1000);
      await svcZ.submitDuelMove(matchId, { a: pairs[i][0], b: pairs[i][1] });
    }
    assert.equal(be.dump(paths.match(matchId, 'duel/turn/n')), 3);

    // Chưa đủ 20 s: uidA đòi pass → too_early_pass
    be.advance(10000);
    await svcZ.heartbeat(matchId);
    await svcA.heartbeat(matchId);
    await assert.rejects(() => svcA.submitDuelMove(matchId, { pass: true }), /too_early_pass/);

    // Đủ 20 s: uidZ đi nước thường & uidA gửi pass ĐỒNG THỜI tại n = 3
    be.advance(DUEL_TURN_MS - 10000);
    const [resZ, resA] = await Promise.allSettled([
      svcZ.submitDuelMove(matchId, { a: pairs[3][0], b: pairs[3][1] }),
      svcA.submitDuelMove(matchId, { pass: true }),
    ]);

    const fulfilled = [resZ, resA].filter((r) => r.status === 'fulfilled');
    const rejected = [resZ, resA].filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1, 'phải có đúng 1 bên ghi được moves/3');
    assert.equal(rejected.length, 1, 'bên còn lại phải bị từ chối');
    assert.match(rejected[0].reason?.message || '', /stale_index/, 'bên thua đua phải nhận lỗi stale_index');

    const duelNode = be.dump(paths.match(matchId, 'duel'));
    assert.ok(duelNode?.moves?.['3'], 'dữ liệu phải có đúng một moves/3');
    assert.equal(duelNode?.moves?.['4'], undefined, 'không được ghi thừa moves/4');
    assert.equal(duelNode?.turn?.n, 4, 'duel/turn.n phải là 4 sau nước n = 3');

    // Quá giờ trận (+ grace) → từ chối ghi nước mới (thử trên đúng người đang có lượt)
    be.advance(MATCH_TYPES.duel.durationMs + MATCH_GRACE_MS + 1000);
    const curTurnSvc = duelNode.turn.uid === 'uidZ' ? svcZ : svcA;
    await assert.rejects(
      () => curTurnSvc.submitDuelMove(matchId, { a: pairs[4][0], b: pairs[4][1] }),
      /too_late|game_over/
    );
  });
});

describe('T35 · Kiểm tra tĩnh rules, kiến trúc & UI CardDuelGame', () => {
  test('Ca 11 (Spec Ca 9): database.rules.json có nhánh online.matches.$match.duel (moves.$n & turn) đúng 12 lá + 20 s và checkRules 0 lỗi', () => {
    const raw = fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8');
    const parsed = JSON.parse(raw);
    const matchNode = parsed.rules?.online?.matches?.$match;
    assert.ok(matchNode, 'thiếu online.matches.$match');

    const duel = matchNode.duel;
    assert.ok(duel && typeof duel === 'object', 'thiếu nhánh online.matches.$match.duel');

    const moveRule = duel.moves?.$n;
    assert.ok(moveRule && typeof moveRule === 'object', 'thiếu nhánh online.matches.$match.duel.moves.$n');
    const moveWrite = String(moveRule['.write'] || '');
    assert.ok(moveWrite.includes('!data.exists()'), 'moves.$n .write phải chỉ cho tạo (!data.exists())');
    assert.ok(moveWrite.includes('duel'), 'moves.$n .write phải kiểm loại trận duel');
    assert.ok(moveWrite.includes('countdown'), 'moves.$n .write phải kiểm phase countdown');
    assert.ok(moveWrite.includes('roster'), 'moves.$n .write phải kiểm người ghi thuộc roster');
    assert.ok(moveWrite.includes('2000'), 'moves.$n .write phải cho độ trễ cuối trận 2000 ms');

    const moveText = JSON.stringify(moveRule);
    assert.ok(moveText.includes('20000'), 'moves.$n phải kiểm thời hạn pass 20000 ms');
    assert.ok(moveText.includes('auth.uid'), 'moves.$n phải đối chiếu by == auth.uid');
    assert.ok(moveText.includes('now'), 'moves.$n phải đối chiếu at == now');
    assert.ok(
      moveText.includes('<= 11') || moveText.includes('< 12'),
      'Mục 8 Q2: rules a/b phải giới hạn 0..11 (12 lá, lưới 3×4)'
    );
    assert.equal(moveText.includes('<= 15') || moveText.includes('< 16'), false, 'rules không được cho chỉ số 12..15 của bàn 4×4 cũ');
    assert.equal(moveRule.$other?.['.validate'], false, 'moves.$n phải có $other/.validate: false');

    const turnRule = duel.turn;
    assert.ok(turnRule && typeof turnRule === 'object', 'thiếu nhánh online.matches.$match.duel.turn');
    const turnText = JSON.stringify(turnRule);
    assert.ok(String(turnRule['.write'] || '').includes('roster'), 'duel.turn .write phải kiểm roster');
    assert.ok(turnText.includes('moves/'), 'duel.turn phải đối chiếu nước vừa ghi trong moves/');
    assert.ok(turnText.includes('now'), 'duel.turn phải đối chiếu at == now');
    assert.equal(turnRule.$other?.['.validate'], false, 'duel.turn phải có $other/.validate: false');

    // Kiểm tĩnh toàn bộ rules bằng scripts/check-rules.mjs: phải 0 lỗi!
    const issues = checkRules(parsed);
    const errors = issues.filter((i) => i.level === 'error');
    assert.deepEqual(errors, [], `checkRules báo lỗi sau khi thêm duel: ${JSON.stringify(errors)}`);
  });

  test('Ca 12: kiến trúc thuần, chỉ dùng thumb/backThumb, nạp lười CardDuelGame & nối MatchLobby / useMatch / GameRoute', () => {
    const logicPath = path.join(SRC_DIR, 'online/logic/cardDuel.js');
    const uiPath = path.join(SRC_DIR, 'components/online/CardDuelGame.jsx');
    const svcPath = path.join(SRC_DIR, 'online/transport/matchService.js');
    const lobbyPath = path.join(SRC_DIR, 'components/online/MatchLobby.jsx');
    const hookPath = path.join(SRC_DIR, 'online/hooks/useMatch.js');
    const routePath = path.join(SRC_DIR, 'game/GameRoute.jsx');

    assert.equal(fs.existsSync(logicPath), true, 'thiếu frontend/src/online/logic/cardDuel.js');
    assert.equal(fs.existsSync(uiPath), true, 'thiếu frontend/src/components/online/CardDuelGame.jsx');

    // Logic thuần: không import bộ bài, firebase, react, three
    const logicSrc = fs.readFileSync(logicPath, 'utf8');
    assert.doesNotMatch(logicSrc, /deckCards|cardCatalog/, 'cardDuel.js không được import deckCards/cardCatalog');
    assert.doesNotMatch(logicSrc, /from\s+['"](firebase|react|three)/, 'cardDuel.js phải là logic thuần');

    // matchService.js không import bộ bài
    const svcSrc = fs.readFileSync(svcPath, 'utf8');
    assert.doesNotMatch(svcSrc, /deckCards|cardCatalog/, 'matchService.js không được import deckCards/cardCatalog');
    assert.match(svcSrc, /\bsubmitDuelMove\b/, 'matchService.js phải có phương thức submitDuelMove');

    // CardDuelGame.jsx: chỉ dùng thumb/backThumb, không full/.back, ảnh lazy+async+alt, không dangerouslySetInnerHTML
    const uiSrc = fs.readFileSync(uiPath, 'utf8');
    assert.doesNotMatch(uiSrc, /\bcard\.image\b/, 'CardDuelGame.jsx không được dùng card.image (bản full)');
    assert.doesNotMatch(uiSrc, /\/assets\/cards\/full\//, 'CardDuelGame.jsx không được dùng ảnh /assets/cards/full/');
    assert.doesNotMatch(uiSrc, /\.back\b(?!Thumb)/, 'CardDuelGame.jsx không được dùng ảnh .back bản lớn (chỉ dùng .backThumb)');
    assert.doesNotMatch(uiSrc, /dangerouslySetInnerHTML/, 'CardDuelGame.jsx không được dùng dangerouslySetInnerHTML');
    assert.match(uiSrc, /backThumb/, 'CardDuelGame.jsx phải dùng backThumb cho mặt úp');
    assert.match(uiSrc, /\bthumb\b/, 'CardDuelGame.jsx phải dùng thumb cho mặt ngửa');
    assert.match(uiSrc, /Bỏ qua lượt/i, 'CardDuelGame.jsx phải có nút "Bỏ qua lượt đối thủ" khi quá 20 s');

    const imgs = extractImgTags(uiSrc);
    assert.ok(imgs.length > 0, 'CardDuelGame.jsx phải có thẻ <img> hiển thị lá bài');
    for (const tag of imgs) {
      assert.match(tag, /loading=["']lazy["']/, `CardDuelGame.jsx <img> thiếu loading="lazy": ${tag}`);
      assert.match(tag, /decoding=["']async["']/, `CardDuelGame.jsx <img> thiếu decoding="async": ${tag}`);
      assert.match(tag, /\balt\s*=/, `CardDuelGame.jsx <img> thiếu thuộc tính alt: ${tag}`);
    }

    // Nối vào MatchLobby (React.lazy), useMatch (submitDuelMove) và GameRoute (createDuelPlugin động)
    const lobbySrc = fs.readFileSync(lobbyPath, 'utf8');
    assert.match(lobbySrc, /MATCH_VIEWS\.duel\s*=\s*lazy\s*\(\s*\(\)\s*=>\s*import\s*\(\s*['"]\.\/CardDuelGame/, 'MatchLobby.jsx phải đăng ký MATCH_VIEWS.duel bằng React.lazy');
    assert.match(lobbySrc, /submitDuelMove/, 'MatchLobby.jsx phải truyền submitDuelMove xuống View');

    const hookSrc = fs.readFileSync(hookPath, 'utf8');
    assert.match(hookSrc, /\bsubmitDuelMove\b/, 'useMatch.js phải cung cấp actions.submitDuelMove');

    const routeSrc = fs.readFileSync(routePath, 'utf8');
    assert.match(routeSrc, /createDuelPlugin/, 'GameRoute.jsx phải nạp động createDuelPlugin cho trận duel');
  });

  test('Ca 13 (QA VERIFY): CardDuelGame dùng mặt úp chung sạch /assets/cards/thumb/back.webp (không dính do-0-back.webp)', () => {
    const uiSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/CardDuelGame.jsx'), 'utf8');

    // Mặt úp chung không được rơi vào do-0-back.webp (Nhà tù Côn Đảo) hay mặt sau riêng có mô tả của lá thường.
    const findIdx = uiSrc.indexOf('DECK_CARDS.find(');
    if (findIdx !== -1) {
      let depth = 0;
      const start = uiSrc.indexOf('(', findIdx);
      let end = -1;
      for (let i = start; i < uiSrc.length; i += 1) {
        if (uiSrc[i] === '(') depth += 1;
        else if (uiSrc[i] === ')') {
          depth -= 1;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      assert.ok(end > start, 'không trích được biểu thức DECK_CARDS.find(...) trong CardDuelGame.jsx');
      const predSrc = uiSrc.slice(start + 1, end);
      const picked = new Function('DECK_CARDS', `return DECK_CARDS.find(${predSrc})`)(DECK_CARDS);
      assert.ok(picked && picked.backThumb, 'DECK_CARDS.find(...) phải trả lá có backThumb');
      assert.equal(
        picked.backThumb,
        '/assets/cards/thumb/back.webp',
        `mặt úp chung phải là /assets/cards/thumb/back.webp (không dùng mặt sau riêng ${picked.backThumb} của lá ${picked.id})`
      );
    } else {
      assert.match(uiSrc, /\/assets\/cards\/thumb\/back\.webp/, 'mặt úp chung phải trỏ tới /assets/cards/thumb/back.webp');
    }
  });

  test('Ca 14 (QA VERIFY): CardDuelGame không cho bấm lại lá thứ nhất để úp lại miễn phí (chống xem trộm toàn bộ 12 lá)', () => {
    const uiSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/CardDuelGame.jsx'), 'utf8');
    assert.doesNotMatch(
      uiSrc,
      /if\s*\(\s*firstSel\s*===\s*i\s*\)\s*\{[^}]*setSel\s*\(\s*null\s*\)/s,
      'CardDuelGame.jsx không được úp lại lá thứ nhất bằng setSel(null) khi bấm trùng ô (lỗ hổng xem trộm bàn)'
    );
  });
});
