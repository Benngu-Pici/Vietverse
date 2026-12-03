// Minigame Đố Vui Thẻ Bài (docs/specs/T34.md mục 1). Logic thuần: không import bộ bài, firebase, react hay three.
// Bộ câu sinh tất định từ match.seed nên mọi client ra cùng câu hỏi; bộ bài truyền vào qua tham số `cards`.
import { createRng } from './bots.js';
import { nameKey } from './names.js';
import { freshPlayers, rosterOf } from './matchMachine.js';

export const QUIZ_QUESTIONS = 8;
export const QUIZ_SLOT_MS = 12000; // mỗi câu: 10 s trả lời + 2 s xem đáp án
export const QUIZ_ANSWER_MS = 10000;
export const QUIZ_LATENCY_GRACE_MS = 1000; // đáp án đến trễ ≤ 1 s sau hạn vẫn tính (điểm sàn)
export const QUIZ_BASE_POINTS = 500;
export const QUIZ_SPEED_POINTS = 500; // tối đa 1000/câu → 8000/trận = MATCH_TYPES.quiz.maxScore
const EARLY_TOLERANCE_MS = 500; // gửi sớm hơn qStart quá 500 ms = 0 điểm (rules: now >= qStart - 500)

const str = (v) => (typeof v === 'string' ? v : '');
/** Chuẩn hóa đầy đủ (không cắt 24 ký tự như nameKey) để dò tên trong mô tả. */
const fullKey = (s) => str(s)
  .replace(/[đĐ]/g, 'd')
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

const canDesc = (card) => {
  const desc = str(card.description).trim();
  if (!desc) return false;
  if (fullKey(desc).includes(fullKey(card.name))) return false;
  return !nameKey(desc).includes(nameKey(card.name));
};
const canImage = (card) => str(card.thumb).length > 0;

/** Xáo Fisher–Yates tại chỗ bằng rng. */
function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

/**
 * Bể câu hỏi: lá có `name` khác rỗng, bỏ lá trùng tên (giữ lá đầu theo thứ tự mảng),
 * và dùng được ít nhất một kiểu câu ('desc' hoặc 'image').
 * @param {Array<{id,name,type,description?,thumb?}>} cards @returns {Array}
 */
export function quizPool(cards) {
  const out = [];
  const seen = new Set();
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card !== 'object') continue;
    const key = nameKey(card.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (!canDesc(card) && !canImage(card)) continue;
    out.push(card);
  }
  return out;
}

/**
 * Sinh bộ câu tất định (chỉ dùng một rng = createRng(seed), gọi đúng thứ tự trong spec T34 mục 1).
 * @param {number} seed @param {Array} cards @param {number} [count=QUIZ_QUESTIONS]
 */
export function buildQuiz(seed, cards, count = QUIZ_QUESTIONS) {
  const rng = createRng(seed);
  const pool = quizPool(cards);
  const order = shuffle(pool.slice(), rng);
  const n = Math.max(0, Math.min(Math.floor(Number(count) || 0), order.length));
  const quiz = [];
  for (let q = 0; q < n; q += 1) {
    const card = order[q];
    let kind = rng() < 0.5 ? 'image' : 'desc';
    if (kind === 'image' && !canImage(card)) kind = 'desc';
    else if (kind === 'desc' && !canDesc(card)) kind = 'image';

    let candidates = pool.filter((c) => c !== card && c.type === card.type);
    if (candidates.length < 3) candidates = pool.filter((c) => c !== card);
    const distractors = shuffle(candidates.slice(), rng).slice(0, 3);
    const options = shuffle([card, ...distractors], rng).map((c) => ({ cardId: c.id, name: c.name }));
    quiz.push({
      q,
      kind,
      cardId: card.id,
      prompt: kind === 'desc' ? str(card.description).trim() : null,
      image: kind === 'image' ? card.thumb : null,
      options,
      answer: options.findIndex((o) => o.cardId === card.id),
    });
  }
  return quiz;
}

/**
 * Câu đang diễn ra.
 * @returns {{ index:number, stage:'before'|'answer'|'reveal'|'done', msLeft:number, qStart:number }}
 */
export function quizClock(startAt, now) {
  const s = Number(startAt) || 0;
  const t = Number(now) || 0;
  if (t < s) return { index: 0, stage: 'before', msLeft: s - t, qStart: s };
  const index = Math.floor((t - s) / QUIZ_SLOT_MS);
  if (index >= QUIZ_QUESTIONS) {
    return { index: QUIZ_QUESTIONS, stage: 'done', msLeft: 0, qStart: s + QUIZ_QUESTIONS * QUIZ_SLOT_MS };
  }
  const qStart = s + index * QUIZ_SLOT_MS;
  const within = t - qStart;
  if (within < QUIZ_ANSWER_MS) return { index, stage: 'answer', msLeft: QUIZ_ANSWER_MS - within, qStart };
  return { index, stage: 'reveal', msLeft: QUIZ_SLOT_MS - within, qStart };
}

/** Điểm một câu. elapsed = at - qStart. */
export function scoreAnswer(question, answer, qStart) {
  if (!question || !answer || typeof answer !== 'object') return 0;
  if (Number(answer.c) !== question.answer) return 0;
  const elapsed = Number(answer.at) - Number(qStart);
  if (!Number.isFinite(elapsed)) return 0;
  if (elapsed < -EARLY_TOLERANCE_MS) return 0;
  if (elapsed > QUIZ_ANSWER_MS + QUIZ_LATENCY_GRACE_MS) return 0;
  const e = Math.min(QUIZ_ANSWER_MS, Math.max(0, elapsed));
  return QUIZ_BASE_POINTS + Math.floor(QUIZ_SPEED_POINTS * (1 - e / QUIZ_ANSWER_MS));
}

/**
 * Chỉ giữ lần trả lời đầu tiên (at nhỏ nhất, hòa giữ phần tử xuất hiện trước) cho mỗi (uid, q).
 * @param {{uid:string, q:number, c:number, at:number}[]} events
 * @returns {Record<string, Record<number,{c:number, at:number}>>}
 */
export function firstAnswers(events) {
  const out = {};
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || typeof e.uid !== 'string') continue;
    const q = Number(e.q);
    if (!Number.isInteger(q)) continue;
    const byQ = out[e.uid] || (out[e.uid] = {});
    const prev = byQ[q];
    if (!prev || Number(e.at) < prev.at) byQ[q] = { c: Number(e.c), at: Number(e.at) };
  }
  return out;
}

/**
 * @param {Array} quiz @param {object|null} answers dạng RTDB answers/{uid}/{q} (object hoặc mảng)
 * @param {number} startAt @param {string[]} roster
 * @returns {Record<string,{s:number, t:number, d:0|1, correct:number}>}
 */
export function scoreQuiz(quiz, answers, startAt, roster) {
  const all = answers && typeof answers === 'object' ? answers : {};
  const out = {};
  for (const uid of Array.isArray(roster) ? roster : []) {
    const mine = all[uid] && typeof all[uid] === 'object' ? all[uid] : {};
    let s = 0;
    let t = 0;
    let correct = 0;
    let answered = 0;
    for (const [key, a] of Object.entries(mine)) {
      if (!a || typeof a !== 'object') continue;
      const q = Number(key);
      const question = Array.isArray(quiz) ? quiz[q] : null;
      if (!question) continue;
      answered += 1;
      const qStart = Number(startAt) + q * QUIZ_SLOT_MS;
      const pts = scoreAnswer(question, a, qStart);
      if (pts > 0) {
        s += pts;
        correct += 1;
        t += Math.min(QUIZ_ANSWER_MS, Math.max(0, Number(a.at) - qStart));
      }
    }
    out[uid] = { s, t, d: answered >= QUIZ_QUESTIONS ? 1 : 0, correct };
  }
  return out;
}

/**
 * Plugin cho khung trận T25. Cache buildQuiz theo seed.
 * @param {Array} cards @returns {{scoresOf:Function, allDone:Function, quizOf:Function}}
 */
export function createQuizPlugin(cards) {
  const cache = new Map();
  const quizOf = (seed) => {
    const key = Number(seed) || 0;
    if (!cache.has(key)) {
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(key, buildQuiz(key, cards));
    }
    return cache.get(key);
  };
  return {
    quizOf,
    scoresOf(m) {
      if (!m) return {};
      return scoreQuiz(quizOf(m.seed), m.answers, m.startAt, rosterOf(m));
    },
    allDone(m, now) {
      if (!m) return false;
      if (quizClock(m.startAt, now).stage === 'done') return true;
      const roster = new Set(rosterOf(m));
      const alive = freshPlayers(m, now).filter((u) => roster.has(u));
      if (!alive.length) return false;
      const answers = m.answers && typeof m.answers === 'object' ? m.answers : {};
      return alive.every((u) => answers[u] && answers[u][QUIZ_QUESTIONS - 1]);
    },
  };
}
