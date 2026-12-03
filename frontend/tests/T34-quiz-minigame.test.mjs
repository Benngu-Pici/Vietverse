// T34 — Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ DECK_CARDS).
// Spec: docs/specs/T34.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DECK_CARDS } from '../src/game/content/deckCards.js';
import { nameKey } from '../src/online/logic/names.js';
import { createMemoryBackend } from '../src/online/store/memoryStore.js';
import { createOnline } from '../src/online/transport/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const FRONTEND_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadQuiz = () => import('../src/online/logic/quiz.js');
const loadMatchMachine = () => import('../src/online/logic/matchMachine.js');

/** Tạo 3 client online dùng memoryStore (T34 bật MATCH_TYPES.quiz.enabled = true). */
function makeQuizTrio() {
  const be = createMemoryBackend();
  const storeA = be.client('uidA');
  const storeB = be.client('uidB');
  const storeC = be.client('uidC');
  const a = createOnline({ store: storeA });
  const b = createOnline({ store: storeB });
  const c = createOnline({ store: storeC });
  return { be, storeA, storeB, storeC, a, b, c };
}

/** Rút mọi thẻ <img ...> trong mã nguồn JSX. */
function extractImgTags(src) {
  return src.match(/<img\b[^>]*>/gs) || [];
}

describe('T34 · Hằng số & logic thuần Đố Vui Thẻ Bài (online/logic/quiz.js)', () => {
  test('Ca 1: hằng số QUIZ_* khớp MATCH_TYPES.quiz (96000 ms, maxScore 8000, enabled = true)', async () => {
    const q = await loadQuiz();
    const mm = await loadMatchMachine();

    assert.equal(q.QUIZ_QUESTIONS, 8);
    assert.equal(q.QUIZ_SLOT_MS, 12000);
    assert.equal(q.QUIZ_ANSWER_MS, 10000);
    assert.equal(q.QUIZ_LATENCY_GRACE_MS, 1000);
    assert.equal(q.QUIZ_BASE_POINTS, 500);
    assert.equal(q.QUIZ_SPEED_POINTS, 500);

    assert.equal(mm.MATCH_TYPES.quiz.enabled, true, 'T34 phải bật MATCH_TYPES.quiz.enabled = true');
    assert.equal(q.QUIZ_QUESTIONS * q.QUIZ_SLOT_MS, mm.MATCH_TYPES.quiz.durationMs);
    assert.equal(q.QUIZ_QUESTIONS * (q.QUIZ_BASE_POINTS + q.QUIZ_SPEED_POINTS), mm.MATCH_TYPES.quiz.maxScore);
  });

  test('Ca 2: buildQuiz tất định theo seed (cùng seed → cùng bộ câu, seed khác → bộ câu khác)', async () => {
    const { buildQuiz } = await loadQuiz();

    const a = buildQuiz(12345, DECK_CARDS);
    const b = buildQuiz(12345, DECK_CARDS);
    assert.deepEqual(a, b, 'cùng seed phải sinh cùng bộ câu trên mọi client');

    const c = buildQuiz(98765, DECK_CARDS);
    const sameAll = a.every((q, i) => q.cardId === c[i]?.cardId);
    assert.equal(sameAll, false, 'seed khác phải sinh ít nhất một cardId khác');
  });

  test('Ca 3 & Ca 4: kiểm 50 seed — 8 câu khác cardId, 4 đáp án không trùng tên, desc không lộ tên, image chỉ dùng thumb .webp', async () => {
    const { buildQuiz } = await loadQuiz();
    let descCount = 0;
    let imageCount = 0;

    for (let seed = 1; seed <= 50; seed += 1) {
      const quiz = buildQuiz(seed * 7919, DECK_CARDS);
      assert.equal(quiz.length, 8, `seed ${seed}: phải có đủ 8 câu`);

      const answerCardIds = new Set(quiz.map((q) => q.cardId));
      assert.equal(answerCardIds.size, 8, `seed ${seed}: 8 câu phải có 8 cardId đáp án khác nhau`);

      quiz.forEach((q, idx) => {
        assert.equal(q.q, idx, `seed ${seed}: chỉ số q phải là ${idx}`);
        assert.equal(q.options.length, 4, `seed ${seed} câu ${idx}: phải có đúng 4 đáp án`);

        const optNames = new Set(q.options.map((o) => nameKey(o.name)));
        assert.equal(optNames.size, 4, `seed ${seed} câu ${idx}: 4 đáp án không được trùng tên`);

        assert.equal(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, true);
        assert.equal(q.options[q.answer].cardId, q.cardId, 'options[answer].cardId phải khớp cardId đáp án');

        if (q.kind === 'desc') {
          descCount += 1;
          assert.equal(typeof q.prompt, 'string');
          assert.ok(q.prompt.trim().length > 0, 'câu desc phải có prompt khác rỗng');
          assert.equal(q.image, null, 'câu desc phải có image = null');
          const correctNameKey = nameKey(q.options[q.answer].name);
          assert.equal(
            nameKey(q.prompt).includes(correctNameKey),
            false,
            `câu desc không được chứa tên lá "${q.options[q.answer].name}" trong mô tả`
          );
        } else if (q.kind === 'image') {
          imageCount += 1;
          assert.equal(typeof q.image, 'string');
          assert.equal(q.image.startsWith('/assets/cards/thumb/'), true, `ảnh phải nằm dưới /assets/cards/thumb/, nhận: ${q.image}`);
          assert.equal(q.image.endsWith('.webp'), true, `ảnh phải kết thúc .webp, nhận: ${q.image}`);
          assert.equal(q.prompt, null, 'câu image phải có prompt = null');
        } else {
          assert.fail(`kind không hợp lệ: ${q.kind}`);
        }
      });
    }

    assert.ok(descCount > 0, '50 seed phải sinh được câu kiểu desc');
    assert.ok(imageCount > 0, '50 seed phải sinh được câu kiểu image');
  });

  test('Ca 5: quizPool lọc bỏ tên rỗng và loại lá trùng tên (giữ lá đầu)', async () => {
    const { quizPool } = await loadQuiz();

    const pool = quizPool(DECK_CARDS);
    assert.ok(pool.length >= 40, 'bể DECK_CARDS phải có ít nhất 40 lá hợp lệ');
    const seen = new Set();
    for (const card of pool) {
      assert.ok(card.name && card.name.trim().length > 0);
      const k = nameKey(card.name);
      assert.equal(seen.has(k), false, `quizPool vẫn còn tên trùng: ${card.name}`);
      seen.add(k);
    }

    // Kiểm với mảng giả lập có tên trùng & tên rỗng
    const mock = [
      { id: 'c1', name: 'Hoa Sen', type: 'phep', thumb: '/assets/cards/thumb/a.webp' },
      { id: 'c2', name: 'hoa sen', type: 'phep', thumb: '/assets/cards/thumb/b.webp' },
      { id: 'c3', name: '   ', type: 'thuong', thumb: '/assets/cards/thumb/c.webp' },
      { id: 'c4', name: 'Trống Đồng', type: 'phep', thumb: '/assets/cards/thumb/d.webp' },
    ];
    const mockPool = quizPool(mock);
    assert.deepEqual(mockPool.map((c) => c.id), ['c1', 'c4'], 'phải giữ lá đầu tiên khi trùng tên và bỏ tên rỗng');
  });

  test('Ca 6: quizClock tính đúng mốc before / answer / reveal / sang câu mới / done', async () => {
    const { quizClock } = await loadQuiz();

    const before = quizClock(1000, 500);
    assert.equal(before.stage, 'before');
    assert.equal(before.index, 0);

    const q0Start = quizClock(1000, 1000);
    assert.equal(q0Start.index, 0);
    assert.equal(q0Start.stage, 'answer');
    assert.equal(q0Start.msLeft, 10000);
    assert.equal(q0Start.qStart, 1000);

    const q0Reveal = quizClock(1000, 11500);
    assert.equal(q0Reveal.index, 0);
    assert.equal(q0Reveal.stage, 'reveal');
    assert.equal(q0Reveal.qStart, 1000);

    const q1Start = quizClock(1000, 13000);
    assert.equal(q1Start.index, 1);
    assert.equal(q1Start.stage, 'answer');
    assert.equal(q1Start.qStart, 13000);
    assert.equal(q1Start.msLeft, 10000);

    const done = quizClock(1000, 97000);
    assert.equal(done.stage, 'done');
  });

  test('Ca 7: scoreAnswer chấm theo tốc độ, giữ điểm sàn trong grace 1 s, quá hạn/sai/trước giờ = 0', async () => {
    const { scoreAnswer } = await loadQuiz();
    const question = { q: 0, kind: 'image', cardId: 'do-0', prompt: null, image: '/assets/cards/thumb/do-0.webp', options: [], answer: 2 };
    const qStart = 10000;

    assert.equal(scoreAnswer(question, { c: 2, at: qStart + 0 }, qStart), 1000);
    assert.equal(scoreAnswer(question, { c: 2, at: qStart + 5000 }, qStart), 750);
    assert.equal(scoreAnswer(question, { c: 2, at: qStart + 10000 }, qStart), 500);
    assert.equal(scoreAnswer(question, { c: 2, at: qStart + 10900 }, qStart), 500, 'trong grace ≤ 1 s vẫn được điểm sàn 500');
    assert.equal(scoreAnswer(question, { c: 2, at: qStart + 11001 }, qStart), 0, 'quá hạn + grace phải = 0 điểm');
    assert.equal(scoreAnswer(question, { c: 1, at: qStart + 1000 }, qStart), 0, 'chọn sai phải = 0 điểm');
    assert.equal(scoreAnswer(question, { c: 2, at: qStart - 600 }, qStart), 0, 'gửi trước giờ < -500 ms phải = 0 điểm');
    assert.equal(scoreAnswer(question, null, qStart), 0);
  });

  test('Ca 8: firstAnswers chỉ giữ lần trả lời sớm nhất (hòa giữ phần tử xuất hiện trước)', async () => {
    const { firstAnswers } = await loadQuiz();

    const res = firstAnswers([
      { uid: 'a', q: 0, c: 1, at: 5 },
      { uid: 'a', q: 0, c: 2, at: 3 },
      { uid: 'a', q: 0, c: 3, at: 3 },
      { uid: 'b', q: 1, c: 0, at: 10 },
    ]);

    assert.deepEqual(res.a[0], { c: 2, at: 3 });
    assert.deepEqual(res.b[1], { c: 0, at: 10 });
  });

  test('Ca 9 & Ca 10: scoreQuiz + rankScores và createQuizPlugin (scoresOf + allDone)', async () => {
    const { buildQuiz, scoreQuiz, createQuizPlugin, QUIZ_SLOT_MS } = await loadQuiz();
    const { rankScores, MATCH_TYPES } = await loadMatchMachine();

    const seed = 2026;
    const startAt = 50000;
    const quiz = buildQuiz(seed, DECK_CARDS);

    const answersA = {};
    for (let i = 0; i < quiz.length; i += 1) {
      answersA[i] = { q: i, c: quiz[i].answer, at: startAt + i * QUIZ_SLOT_MS };
    }
    const answers = {
      a: answersA,
      b: { 0: { q: 0, c: quiz[0].answer, at: startAt + 5000 } },
    };

    const scored = scoreQuiz(quiz, answers, startAt, ['a', 'b', 'c']);
    assert.deepEqual(scored.a, { s: 8000, t: 0, d: 1, correct: 8 });
    assert.deepEqual(scored.b, { s: 750, t: 5000, d: 0, correct: 1 });
    assert.deepEqual(scored.c, { s: 0, t: 0, d: 0, correct: 0 });

    const ranked = rankScores(scored, ['a', 'b', 'c'], MATCH_TYPES.quiz.durationMs);
    assert.deepEqual(ranked.map((r) => r.uid), ['a', 'b', 'c']);
    assert.equal(ranked[0].r, 1);

    // Ca 10: createQuizPlugin
    const plugin = createQuizPlugin(DECK_CARDS);
    const m = {
      type: 'quiz',
      seed,
      startAt,
      endAt: startAt + MATCH_TYPES.quiz.durationMs,
      roster: { a: true, b: true, c: true },
      players: {
        a: { n: 'A', seat: 0, j: 1, ready: true, hb: startAt + 1000 },
        b: { n: 'B', seat: 1, j: 2, ready: true, hb: startAt + 1000 },
        c: { n: 'C', seat: 2, j: 3, ready: true, hb: startAt + 1000 },
      },
      answers,
    };
    assert.deepEqual(plugin.scoresOf(m, startAt + 1000), scored);
    assert.equal(plugin.allDone(m, startAt + 1000), false, 'chưa hết giờ và B/C chưa xong câu cuối → allDone false');
    assert.equal(plugin.allDone(m, startAt + MATCH_TYPES.quiz.durationMs), true, 'quizClock done → allDone true');
  });
});

describe('T34 · matchService.submitAnswer & finalize với plugin quiz (memoryStore)', () => {
  test('Ca 11: submitAnswer ghi answers/uid/q, chặn already_answered / too_early / too_late / not_in_roster', async () => {
    const { QUIZ_ANSWER_MS, QUIZ_LATENCY_GRACE_MS } = await loadQuiz();
    const { MATCH_COUNTDOWN_MS } = await loadMatchMachine();
    const { be, storeA, a, b, c } = makeQuizTrio();

    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await c.matches.join(matchId, { name: 'Cúc' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    // C chưa ready → ngoài roster
    await a.matches.start(matchId);

    // Chưa tới startAt → too_early
    await assert.rejects(() => a.matches.submitAnswer(matchId, 0, 1), /too_early/);

    // Vào câu 0
    be.advance(MATCH_COUNTDOWN_MS);
    await assert.rejects(() => c.matches.submitAnswer(matchId, 0, 1), /not_in_roster/);
    await assert.rejects(() => a.matches.submitAnswer(matchId, 1, 0), /too_early/);

    const tAns = storeA.now();
    await a.matches.submitAnswer(matchId, 0, 2);
    assert.deepEqual(be.dump(`online/matches/${matchId}/answers/uidA/0`), { q: 0, c: 2, at: tAns });

    // Gửi lại câu 0 → already_answered, giữ nguyên đáp án đầu
    await assert.rejects(() => a.matches.submitAnswer(matchId, 0, 3), /already_answered/);
    assert.equal(be.dump(`online/matches/${matchId}/answers/uidA/0/c`), 2);

    // Qua hạn câu 0 + grace + 1 ms → B gửi câu 0 bị too_late
    be.advance(QUIZ_ANSWER_MS + QUIZ_LATENCY_GRACE_MS + 1);
    await assert.rejects(() => b.matches.submitAnswer(matchId, 0, 1), /too_late/);
  });

  test('Ca 12: hết 96 s + grace, host runHostDuties với createQuizPlugin chốt result.rank khớp scoreQuiz', async () => {
    const { buildQuiz, scoreQuiz, createQuizPlugin, QUIZ_SLOT_MS } = await loadQuiz();
    const { MATCH_COUNTDOWN_MS, MATCH_GRACE_MS, MATCH_TYPES, rankScores } = await loadMatchMachine();
    const { be, a, b } = makeQuizTrio();

    const { matchId } = await a.matches.open('kp-1', 'quiz', { name: 'An' });
    await b.matches.join(matchId, { name: 'Bình' });
    await a.matches.setReady(matchId, true);
    await b.matches.setReady(matchId, true);
    await a.matches.start(matchId);

    const m0 = be.dump(`online/matches/${matchId}`);
    const quiz = buildQuiz(m0.seed, DECK_CARDS);

    // Câu 0: A trả lời ngay (1000 điểm), B trả lời sau 5 s (750 điểm)
    be.advance(MATCH_COUNTDOWN_MS);
    await a.matches.submitAnswer(matchId, 0, quiz[0].answer);
    be.advance(5000);
    await b.matches.submitAnswer(matchId, 0, quiz[0].answer);

    // Câu 1: A trả lời đúng sau 1 s (950 điểm), B trả lời sai (0 điểm)
    be.advance(QUIZ_SLOT_MS - 5000);
    be.advance(1000);
    await a.matches.submitAnswer(matchId, 1, quiz[1].answer);
    await b.matches.submitAnswer(matchId, 1, (quiz[1].answer + 1) % 4);

    // Đi tiếp tới endAt + MATCH_GRACE_MS, giữ nhịp tim mỗi 10 s
    let left = MATCH_TYPES.quiz.durationMs + MATCH_GRACE_MS - (QUIZ_SLOT_MS + 1000);
    while (left > 0) {
      const step = Math.min(10000, left);
      be.advance(step);
      await a.matches.heartbeat(matchId);
      await b.matches.heartbeat(matchId);
      left -= step;
    }

    const plugin = createQuizPlugin(DECK_CARDS);
    const snapBefore = be.dump(`online/matches/${matchId}`);
    const expectedScores = scoreQuiz(quiz, snapBefore.answers, snapBefore.startAt, ['uidA', 'uidB']);
    const expectedRank = rankScores(expectedScores, ['uidA', 'uidB'], MATCH_TYPES.quiz.durationMs);

    const action = await a.matches.runHostDuties(snapBefore, 'uidA', plugin);
    assert.equal(action, 'finalize');

    const finalMatch = be.dump(`online/matches/${matchId}`);
    assert.equal(finalMatch.phase, 'result');
    for (const row of expectedRank) {
      assert.deepEqual(finalMatch.result.rank[row.uid], { r: row.r, s: row.s, t: row.t });
    }
    assert.equal(finalMatch.result.rank.uidA.r, 1);
    assert.equal(finalMatch.result.rank.uidA.s, 1950);
    assert.equal(finalMatch.result.rank.uidB.r, 2);
    assert.equal(finalMatch.result.rank.uidB.s, 750);
  });
});

describe('T34 · Kiểm tra tĩnh rules, kiến trúc & cô lập bundle QuizGame', () => {
  test('Ca 13: database.rules.json có nhánh answers.$uid.$q kiểm 12000 & !data.exists() và chặn scores cho quiz', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const matchNode = json.rules?.online?.matches?.$match;
    assert.ok(matchNode, 'thiếu online.matches.$match');

    const qRule = matchNode.answers?.$uid?.$q;
    assert.ok(qRule, 'thiếu nhánh online.matches.$match.answers.$uid.$q');
    assert.ok(String(qRule['.write'] || '').includes('!data.exists()'), 'answers.$uid.$q .write phải chỉ cho tạo (!data.exists())');

    const qText = JSON.stringify(qRule);
    assert.ok(qText.includes('12000'), 'answers.$uid.$q .validate phải kiểm khung thời gian 12000 ms');

    const scoresText = JSON.stringify(matchNode.scores || {});
    assert.ok(scoresText.includes('quiz'), 'rules scores phải chặn ghi điểm trực tiếp cho loại quiz');
  });

  test('Ca 15: quiz.js không import deckCards/firebase/react; matchService không import deckCards; QuizGame.jsx chỉ dùng thumb & lazy', () => {
    const quizLogicPath = path.join(SRC_DIR, 'online/logic/quiz.js');
    const matchSvcPath = path.join(SRC_DIR, 'online/transport/matchService.js');
    const quizUiPath = path.join(SRC_DIR, 'components/online/QuizGame.jsx');
    const lobbyPath = path.join(SRC_DIR, 'components/online/MatchLobby.jsx');

    assert.equal(fs.existsSync(quizLogicPath), true, 'thiếu online/logic/quiz.js');
    assert.equal(fs.existsSync(quizUiPath), true, 'thiếu components/online/QuizGame.jsx');

    const quizLogicSrc = fs.readFileSync(quizLogicPath, 'utf8');
    assert.doesNotMatch(quizLogicSrc, /deckCards|cardCatalog/, 'online/logic/quiz.js không được import deckCards/cardCatalog');
    assert.doesNotMatch(quizLogicSrc, /from\s+['"](firebase|react|three)/, 'online/logic/quiz.js phải là logic thuần');

    const matchSvcSrc = fs.readFileSync(matchSvcPath, 'utf8');
    assert.doesNotMatch(matchSvcSrc, /deckCards|cardCatalog/, 'online/transport/matchService.js không được import deckCards');

    const quizUiSrc = fs.readFileSync(quizUiPath, 'utf8');
    assert.doesNotMatch(quizUiSrc, /\bcard\.image\b/, 'QuizGame.jsx không được dùng card.image (bản full)');
    assert.doesNotMatch(quizUiSrc, /\/assets\/cards\/full\//, 'QuizGame.jsx không được dùng ảnh /assets/cards/full/');
    assert.doesNotMatch(quizUiSrc, /\.back\b/, 'QuizGame.jsx không được dùng ảnh mặt sau (.back)');

    const imgs = extractImgTags(quizUiSrc);
    assert.ok(imgs.length > 0, 'QuizGame.jsx phải có thẻ <img> hiển thị lá bài kiểu image');
    for (const tag of imgs) {
      assert.match(tag, /loading=["']lazy["']/, `QuizGame.jsx <img> thiếu loading="lazy": ${tag}`);
      assert.match(tag, /decoding=["']async["']/, `QuizGame.jsx <img> thiếu decoding="async": ${tag}`);
      assert.match(tag, /\balt\s*=/, `QuizGame.jsx <img> thiếu thuộc tính alt: ${tag}`);
    }

    const lobbySrc = fs.readFileSync(lobbyPath, 'utf8');
    assert.match(lobbySrc, /QuizGame/, 'MatchLobby.jsx phải đăng ký QuizGame vào MATCH_VIEWS');
    assert.match(lobbySrc, /lazy\s*\(\s*\(\)\s*=>\s*import\s*\(\s*['"]\.\/QuizGame/, 'QuizGame phải được nạp qua React.lazy');
  });

  test('Ca 14: sau build, chunk trang chủ index-*.js không chứa "/assets/cards/thumb/ và QuizGame tách thành chunk riêng', () => {
    const assetsDir = path.join(FRONTEND_DIR, 'dist/assets');
    assert.equal(fs.existsSync(assetsDir), true, 'thiếu frontend/dist/assets — cần chạy npm --prefix frontend run build');

    const files = fs.readdirSync(assetsDir);
    const indexChunks = files.filter((f) => /^index-.*\.js$/.test(f));
    assert.ok(indexChunks.length > 0, 'không tìm thấy chunk index-*.js trong dist/assets');
    for (const f of indexChunks) {
      const text = fs.readFileSync(path.join(assetsDir, f), 'utf8');
      assert.equal(text.includes('"/assets/cards/thumb/'), false, `${f} không được chứa dữ liệu bộ bài "/assets/cards/thumb/`);
    }

    const quizChunks = files.filter((f) => /QuizGame.*\.js$/i.test(f));
    assert.ok(quizChunks.length > 0, 'QuizGame phải nằm ở chunk riêng (QuizGame-*.js) trong frontend/dist/assets sau build');
  });

  test('Hồi quy CSS T34 ↔ ChallengeModal: online.css không định nghĩa trần .vv-quiz-options/.vv-quiz-opt đụng game.css', () => {
    const onlineCss = fs.readFileSync(path.join(SRC_DIR, 'components/online/online.css'), 'utf8');
    // Bỏ comment để kiểm tra selector thật
    const stripped = onlineCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const selectors = [...stripped.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim());
    for (const group of selectors) {
      for (const sel of group.split(',').map((s) => s.trim())) {
        if (!/\.vv-quiz-(options|opt)\b/.test(sel)) continue;
        assert.match(
          sel,
          /\.vv-quiz\s+\.vv-quiz-(options|opt)\b/,
          `Selector "${sel}" trong online.css đụng trực tiếp .vv-quiz-options/.vv-quiz-opt của ChallengeModal trong game.css (làm mất màu #8E191B của QuizGame và biến chữ đáp án sai thành trắng trên nền hồng nhạt). Cần đặt dưới .vv-quiz hoặc đổi tên class riêng.`
        );
      }
    }
  });
});
