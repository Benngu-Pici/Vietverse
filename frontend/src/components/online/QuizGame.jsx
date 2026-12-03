// Đố Vui Thẻ Bài thời gian thực (docs/specs/T34.md mục 4). Nạp lười qua MATCH_VIEWS.quiz trong MatchLobby.
// Chỉ dùng ảnh thumb của lá bài (không dùng bản lớn hay mặt sau). Văn bản người dùng chỉ render bằng text node.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DECK_CARDS } from '../../game/content/cardCatalog.js';
import {
  QUIZ_ANSWER_MS,
  QUIZ_QUESTIONS,
  buildQuiz,
  quizClock,
  scoreAnswer,
  scoreQuiz,
} from '../../online/logic/quiz.js';
import { MATCH_TYPES, rankScores, rosterOf } from '../../online/logic/matchMachine.js';

const TICK_MS = 200;
const ERROR_TEXT = {
  already_answered: 'Bạn đã trả lời câu này.',
  too_late: 'Hết giờ trả lời câu này.',
  too_early: 'Chưa tới câu này.',
  not_in_roster: 'Bạn đang xem trận, chưa tham gia.',
};
const KEY_TO_CHOICE = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
const RING_R = 20;
const RING_LEN = 2 * Math.PI * RING_R;

/**
 * @param {{ match:object, now:number, me:{uid:string,name?:string}|string, onAnswer:(q:number, c:number)=>Promise<void>, nowFn?:()=>number }} props
 */
export default function QuizGame({ match, now, me, onAnswer, nowFn }) {
  const myUid = typeof me === 'string' ? me : me?.uid;
  const seed = Number(match?.seed) || 0;
  const startAt = Number(match?.startAt) || 0;
  const quiz = useMemo(() => buildQuiz(seed, DECK_CARDS), [seed]);
  const [t, setT] = useState(() => (nowFn ? nowFn() : Number(now) || 0));
  const [picked, setPicked] = useState({}); // q → c (chọn tại máy, trước khi máy chủ xác nhận)
  const [note, setNote] = useState('');

  // Có nowFn: tự tick, interval chỉ tạo lại khi nowFn đổi (không phụ thuộc `now` đổi mỗi giây).
  useEffect(() => {
    if (!nowFn) return undefined;
    setT(nowFn());
    const id = setInterval(() => setT(nowFn()), TICK_MS);
    return () => clearInterval(id);
  }, [nowFn]);

  // Không có nowFn: đồng bộ theo prop `now`.
  useEffect(() => {
    if (!nowFn) setT(Number(now) || 0);
  }, [nowFn, now]);

  const clk = quizClock(startAt, t);
  const question = clk.stage === 'answer' || clk.stage === 'reveal' ? quiz[clk.index] : null;
  const myAnswers = (match?.answers && match.answers[myUid]) || {};
  const serverAnswer = question ? myAnswers[question.q] : null;
  const myChoice = serverAnswer ? Number(serverAnswer.c) : question && picked[question.q] !== undefined ? picked[question.q] : null;
  const locked = myChoice !== null || clk.stage !== 'answer';
  const inRoster = Boolean(match?.roster && match.roster[myUid]);

  const choose = (c) => {
    if (!question || locked || !inRoster) return;
    const q = question.q;
    setPicked((prev) => ({ ...prev, [q]: c }));
    setNote('');
    Promise.resolve(onAnswer?.(q, c)).catch((err) => {
      const code = err?.message;
      setNote(ERROR_TEXT[code] || 'Chưa gửi được đáp án. Thử lại nhé.');
      if (code !== 'already_answered') {
        setPicked((prev) => {
          const next = { ...prev };
          delete next[q];
          return next;
        });
      }
    });
  };

  // Phím 1–4 chọn đáp án (panel quiz đang mở nên GameRoute đã chặn điều khiển nhân vật).
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      const c = KEY_TO_CHOICE[e.code];
      if (c === undefined) return;
      e.preventDefault();
      chooseRef.current(c);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Trong lúc xem đáp án câu i: tải trước ảnh câu i+1 (nếu là câu hình).
  const nextImage = clk.stage === 'reveal' ? quiz[clk.index + 1]?.image || null : null;
  useEffect(() => {
    if (!nextImage) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = nextImage;
  }, [nextImage]);

  const leaders = useMemo(() => {
    if (clk.stage !== 'reveal' && clk.stage !== 'done') return [];
    const roster = rosterOf(match);
    const scored = scoreQuiz(quiz, match?.answers, startAt, roster);
    return rankScores(scored, roster, MATCH_TYPES.quiz.durationMs).slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clk.stage, clk.index, match?.answers, quiz, startAt]);

  const players = match?.players || {};
  const nameOf = (uid) => (uid === myUid ? 'Bạn' : players[uid]?.n || 'Nhà Khám Phá');

  if (clk.stage === 'before') {
    return (
      <div className="vv-quiz">
        <p className="vv-quiz-progress">Đố Vui Thẻ Bài · {QUIZ_QUESTIONS} câu</p>
        <p className="vv-quiz-wait">Câu hỏi đầu tiên sau {Math.max(1, Math.ceil(clk.msLeft / 1000))} giây…</p>
      </div>
    );
  }
  if (clk.stage === 'done' || !question) {
    return (
      <div className="vv-quiz">
        <p className="vv-quiz-progress">Đã xong {QUIZ_QUESTIONS}/{QUIZ_QUESTIONS} câu</p>
        <p className="vv-quiz-wait">Đang chờ chủ trận chốt kết quả…</p>
        <Leaders leaders={leaders} nameOf={nameOf} />
      </div>
    );
  }

  const reveal = clk.stage === 'reveal';
  const ringPart = reveal ? 0 : Math.max(0, Math.min(1, clk.msLeft / QUIZ_ANSWER_MS));
  const myPoints = reveal && serverAnswer ? scoreAnswer(question, serverAnswer, clk.qStart) : 0;
  const thumbSrc = question.kind === 'image' ? question.image : null;

  return (
    <div className="vv-quiz">
      <div className="vv-quiz-top">
        <p className="vv-quiz-progress">Câu {question.q + 1}/{QUIZ_QUESTIONS}</p>
        <svg className="vv-quiz-ring" viewBox="0 0 48 48" role="img" aria-label={reveal ? 'Xem đáp án' : `Còn ${Math.ceil(clk.msLeft / 1000)} giây`}>
          <circle cx="24" cy="24" r={RING_R} className="vv-quiz-ring-bg" />
          <circle cx="24" cy="24" r={RING_R} className="vv-quiz-ring-fg"
            strokeDasharray={RING_LEN} strokeDashoffset={RING_LEN * (1 - ringPart)} />
          <text x="24" y="29" textAnchor="middle">{reveal ? '✓' : Math.ceil(clk.msLeft / 1000)}</text>
        </svg>
      </div>

      {thumbSrc ? (
        <figure className="vv-quiz-figure">
          <img className="vv-quiz-img" src={thumbSrc} alt="Lá bài cần đoán" width="180" height="252" loading="lazy" decoding="async" />
          <figcaption>Lá bài này là gì?</figcaption>
        </figure>
      ) : (
        <blockquote className="vv-quiz-prompt">
          <p>{question.prompt}</p>
          <footer>Mô tả này thuộc lá bài nào?</footer>
        </blockquote>
      )}

      <div className="vv-quiz-options" role="group" aria-label="Chọn đáp án">
        {question.options.map((opt, i) => {
          let cls = 'vv-quiz-opt';
          if (myChoice === i) cls += ' is-picked';
          if (reveal && i === question.answer) cls += ' is-correct';
          else if (reveal && myChoice === i) cls += ' is-wrong';
          return (
            <button key={opt.cardId} type="button" className={cls} disabled={locked || !inRoster}
              aria-pressed={myChoice === i} onClick={() => choose(i)}>
              <kbd>{i + 1}</kbd> <span>{opt.name}</span>
            </button>
          );
        })}
      </div>

      <p className="vv-quiz-status" role="status" aria-live="polite">
        {note || (reveal
          ? (myChoice === null ? 'Bạn chưa chọn đáp án câu này.' : myPoints > 0 ? `Chính xác · +${myPoints} điểm` : 'Chưa đúng · 0 điểm')
          : myChoice !== null ? 'Đã chọn · chờ đáp án' : inRoster ? 'Chọn một đáp án (phím 1–4)' : 'Bạn đang xem trận')}
      </p>
      {reveal && <Leaders leaders={leaders} nameOf={nameOf} />}
    </div>
  );
}

function Leaders({ leaders, nameOf }) {
  if (!leaders.length) return null;
  return (
    <ol className="vv-quiz-leaders" aria-label="Ba người dẫn đầu">
      {leaders.map((row) => (
        <li key={row.uid}>
          <span>{row.r}.</span> <span className="vv-quiz-leader-name">{nameOf(row.uid)}</span> <strong>{row.s}</strong>
        </li>
      ))}
    </ol>
  );
}
