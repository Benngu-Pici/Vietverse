import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCardById } from '../content/cardCatalog';

function ProofreadStage({ mechanic, onSolved, onFeedback }) {
  const [fixedIds, setFixedIds] = useState([]);
  const [lastNote, setLastNote] = useState('');
  const wrongTotal = useMemo(() => mechanic.segments.filter((s) => s.wrong).length, [mechanic]);

  const handleTap = (seg) => {
    if (!seg.clickable) return;
    if (seg.wrong) {
      if (!fixedIds.includes(seg.id)) {
        const next = [...fixedIds, seg.id];
        setFixedIds(next);
        setLastNote(`✓ Đã hiệu đính thành “${seg.fix}”. ${seg.note}`);
        onFeedback?.('good');
        if (next.length >= wrongTotal) {
          setTimeout(() => onSolved(), 650);
        }
      }
    } else {
      setLastNote(`Chi tiết “${seg.text}” là chính xác. ${seg.note}`);
      onFeedback?.('soft');
    }
  };

  return (
    <div className="vv-stage-box">
      <p className="vv-stage-inst">{mechanic.instruction}</p>
      <div className="vv-manuscript">
        {mechanic.segments.map((seg) => {
          if (!seg.clickable) return <span key={seg.id}>{seg.text}</span>;
          const isFixed = fixedIds.includes(seg.id);
          return (
            <button
              key={seg.id}
              type="button"
              className={`vv-token${isFixed ? ' is-fixed' : ''}`}
              onClick={() => handleTap(seg)}
            >
              {isFixed ? seg.fix : seg.text}
            </button>
          );
        })}
      </div>
      <div className="vv-stage-meta">
        <span>
          Đã phát hiện lỗi: <strong>{fixedIds.length}/{wrongTotal}</strong>
        </span>
      </div>
      {lastNote && <p className="vv-feedback-note">{lastNote}</p>}
    </div>
  );
}

function MatchStage({ mechanic, onSolved, onFeedback }) {
  const [selectedCard, setSelectedCard] = useState(null);
  const [placed, setPlaced] = useState({});
  const [note, setNote] = useState('');

  const handlePlace = (slot) => {
    if (!selectedCard) {
      setNote('Hãy chọn một thẻ chú giải bên dưới trước, rồi nhấp vào điểm tương ứng trên hải đồ.');
      return;
    }
    if (slot.answer === selectedCard) {
      const next = { ...placed, [slot.id]: selectedCard };
      setPlaced(next);
      setSelectedCard(null);
      setNote('✓ Chính xác! Nét chú giải trên hải đồ đã sáng rõ trở lại.');
      onFeedback?.('good');
      if (Object.keys(next).length === mechanic.slots.length) {
        setTimeout(() => onSolved(), 650);
      }
    } else {
      setNote('Chưa khớp tọa độ này — hãy đối chiếu kỹ mốc năm hoặc chiến thuật phòng thủ nhé!');
      onFeedback?.('soft');
    }
  };

  const usedIds = new Set(Object.values(placed));

  return (
    <div className="vv-stage-box">
      <p className="vv-stage-inst">{mechanic.instruction}</p>
      <div className="vv-match-slots">
        {mechanic.slots.map((slot) => {
          const cardId = placed[slot.id];
          const card = mechanic.cards.find((c) => c.id === cardId);
          return (
            <button
              key={slot.id}
              type="button"
              className={`vv-match-slot${card ? ' is-filled' : selectedCard ? ' is-target' : ''}`}
              onClick={() => !card && handlePlace(slot)}
            >
              <strong>{slot.label}</strong>
              <span>{card ? card.text : selectedCard ? 'Nhấp để đặt thẻ vào đây' : 'Đang bị sương che mờ…'}</span>
            </button>
          );
        })}
      </div>
      <div className="vv-match-cards">
        {mechanic.cards
          .filter((c) => !usedIds.has(c.id))
          .map((c) => (
            <button
              key={c.id}
              type="button"
              className={`vv-match-card${selectedCard === c.id ? ' is-selected' : ''}`}
              onClick={() => {
                setSelectedCard(c.id);
                setNote('');
              }}
            >
              {c.text}
            </button>
          ))}
      </div>
      {note && <p className="vv-feedback-note">{note}</p>}
    </div>
  );
}

function TimelineStage({ mechanic, onSolved, onFeedback }) {
  const [order, setOrder] = useState(mechanic.initialOrder);
  const [note, setNote] = useState('');

  const move = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrder(next);
    setNote('');
  };

  const verify = () => {
    const ok = order.every((id, idx) => id === mechanic.correctOrder[idx]);
    if (ok) {
      setNote('✓ Tuyệt vời! Dòng chảy lịch sử Gia Định – Sài Gòn – TP.HCM đã khớp hoàn toàn.');
      onFeedback?.('good');
      setTimeout(() => onSolved(), 650);
    } else {
      const rightCount = order.filter((id, idx) => id === mechanic.correctOrder[idx]).length;
      setNote(`Đã đúng ${rightCount}/${order.length} vị trí. Hãy kiểm tra lại mốc trước 1698 và mốc 2/7/1976 nhé!`);
      onFeedback?.('soft');
    }
  };

  return (
    <div className="vv-stage-box">
      <p className="vv-stage-inst">{mechanic.instruction}</p>
      <div className="vv-timeline-list">
        {order.map((id, idx) => {
          const item = mechanic.items[id];
          return (
            <div key={id} className="vv-timeline-row">
              <span className="vv-timeline-idx">{idx + 1}</span>
              <div className="vv-timeline-body">
                <em>{item.tag}</em>
                <p>{item.text}</p>
              </div>
              <div className="vv-timeline-arrows">
                <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} aria-label="Đưa lên">
                  ↑
                </button>
                <button type="button" disabled={idx === order.length - 1} onClick={() => move(idx, 1)} aria-label="Đưa xuống">
                  ↓
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" className="vv-btn-primary" onClick={verify}>
        Kiểm tra dòng thời gian
      </button>
      {note && <p className="vv-feedback-note">{note}</p>}
    </div>
  );
}

function CustomNpcModal({
  npc,
  alreadySolved,
  hints,
  onUseHint,
  onComplete,
  onClose,
  playSound,
}) {
  const quizQuestions = useMemo(() => {
    const raw = npc.challengeData?.quiz || npc.challengeData?.questions;
    return Array.isArray(raw) ? raw.filter((q) => q && Array.isArray(q.options) && q.options.length > 0) : [];
  }, [npc]);

  const hasQuiz = npc.challengeType === 'quiz' && quizQuestions.length > 0;
  const [step, setStep] = useState(alreadySolved && hasQuiz ? 'done' : 'story'); // story | quiz | done
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [hintText, setHintText] = useState('');

  const currentQ = quizQuestions[quizIdx];
  const correctIdx = currentQ ? Number(currentQ.correct) : -1;
  const rewardCard = getCardById(npc.reward?.cardId);
  const dialogueLines =
    Array.isArray(npc.dialogue) && npc.dialogue.length > 0
      ? npc.dialogue
      : [`Xin chào! Mình là ${npc.name}, người giữ chuyện tại ${npc.provinceName}.`];
  const clueText =
    npc.challengeData?.clue ||
    npc.challengeData?.hint ||
    'Hãy tiếp tục khám phá các vùng đảo của Bến Vạn Sắc để tìm thêm dấu tích ẩn!';

  const askDragon = () => {
    if (hintText) return;
    if (hints <= 0) {
      setHintText('Hết lượt Hỏi Rồng Hồng rồi! Hãy bật Đêm đèn lồng (N) soi đủ 3 Dấu Mực Ẩn để nhận thêm +3 lượt nhé.');
      return;
    }
    const ok = onUseHint?.();
    if (!ok) return;
    playSound?.('ink');
    setHintText(currentQ?.hint || 'Gợi ý Rồng Hồng: Hãy đọc kỹ hội thoại của người giữ chuyện nhé!');
  };

  const handlePickOption = (idx) => {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === correctIdx) {
      playSound?.('chime');
    }
  };

  const nextQuiz = () => {
    setHintText('');
    if (picked !== correctIdx) {
      setPicked(null);
      return;
    }
    if (quizIdx + 1 < quizQuestions.length) {
      setQuizIdx(quizIdx + 1);
      setPicked(null);
    } else {
      playSound?.('chime');
      onComplete?.(npc.id);
      setStep('done');
    }
  };

  const handleAcceptClue = () => {
    playSound?.('chime');
    onComplete?.(npc.id);
    onClose?.();
  };

  return (
    <div className="vv-modal-backdrop" role="dialog" aria-modal="true" aria-label={npc.name}>
      <div className="vv-modal-card">
        <header className="vv-modal-head">
          <div className="vv-modal-kicker">
            <span>VIETVERSE · {npc.debugOnly ? 'NPC THỬ NGHIỆM (?DEBUG)' : npc.provinceName.toUpperCase()}</span>
            <h2>{npc.challengeData?.title || npc.provinceName}</h2>
            <p>
              Người giữ chuyện: <strong>{npc.name}</strong> · {npc.role}
            </p>
          </div>
          <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </header>

        <div className="vv-steps-bar">
          <span className={step === 'story' ? 'is-on' : 'is-done'}>1. Trò chuyện</span>
          {hasQuiz ? (
            <>
              <span className={step === 'quiz' ? 'is-on' : step === 'done' ? 'is-done' : ''}>2. Kiểm chứng</span>
              <span className={step === 'done' ? 'is-on' : ''}>3. Hoàn tất</span>
            </>
          ) : (
            <span className={alreadySolved ? 'is-done' : ''}>2. Manh mối</span>
          )}
        </div>

        <div className="vv-modal-body">
          {step === 'story' && (
            <>
              <div className="vv-dialogue-list">
                {dialogueLines.map((line, i) => (
                  <div key={i} className="vv-dialogue-item">
                    <strong>{npc.name}</strong>
                    <p>{line}</p>
                  </div>
                ))}
              </div>

              {npc.source && <a className="vv-btn-ghost" href={npc.source} target="_blank" rel="noreferrer">Nguồn UNESCO ↗</a>}
              {!hasQuiz && !npc.source && (
                <div className={`vv-clue-panel${alreadySolved ? ' is-found' : ''}`}>
                  <div>
                    <strong>{npc.challengeData?.clueTitle || 'Manh mối kho báu'}</strong>
                    <p>{clueText}</p>
                  </div>
                </div>
              )}

              <div className="vv-modal-foot">
                <button type="button" className="vv-btn-ghost" onClick={onClose}>
                  Để sau
                </button>
                {hasQuiz ? (
                  <button type="button" className="vv-btn-primary" onClick={() => setStep('quiz')}>
                    Bắt đầu kiểm chứng →
                  </button>
                ) : (
                  <button type="button" className="vv-btn-primary" onClick={handleAcceptClue}>
                    {npc.source ? 'Ghi vào sổ' : alreadySolved ? 'Đã ghi nhận ✓' : 'Ghi nhận manh mối ✓'}
                  </button>
                )}
              </div>
            </>
          )}

          {step === 'quiz' && currentQ && (
            <>
              <div className="vv-quiz-head">
                <span>
                  Câu kiểm chứng {quizIdx + 1}/{quizQuestions.length}
                </span>
                <button type="button" className="vv-btn-dragon" onClick={askDragon}>
                  Hỏi Rồng Hồng ({hints})
                </button>
              </div>
              <h3 className="vv-quiz-q">{currentQ.q}</h3>
              <div className="vv-quiz-options">
                {currentQ.options.map((opt, idx) => {
                  let cls = 'vv-quiz-opt';
                  if (picked !== null) {
                    if (idx === correctIdx) cls += ' is-right';
                    else if (idx === picked) cls += ' is-wrong';
                  }
                  return (
                    <button key={idx} type="button" className={cls} onClick={() => handlePickOption(idx)}>
                      <i>{String.fromCharCode(65 + idx)}</i>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {hintText && <div className="vv-dragon-hint">{hintText}</div>}

              {picked !== null && (
                <div className={`vv-explain${picked === correctIdx ? ' is-right' : ' is-wrong'}`}>
                  <strong>{picked === correctIdx ? '✓ Chính xác!' : 'Chưa đúng — thử lại nhé!'}</strong>
                  {currentQ.explain && <p>{currentQ.explain}</p>}
                </div>
              )}

              <div className="vv-modal-foot">
                <button type="button" className="vv-btn-ghost" onClick={onClose}>
                  Đóng
                </button>
                {picked !== null && (
                  <button type="button" className="vv-btn-primary" onClick={nextQuiz}>
                    {picked !== correctIdx
                      ? 'Chọn lại đáp án'
                      : quizIdx + 1 < quizQuestions.length
                        ? 'Câu tiếp theo →'
                        : 'Hoàn thành →'}
                  </button>
                )}
              </div>
            </>
          )}

          {step === 'done' && (
            <div className="vv-done-panel">
              <div className="vv-done-seal">ĐÃ HOÀN THÀNH</div>
              <h3>Cảm ơn bạn đã trò chuyện cùng {npc.name}!</h3>
              <p>
                Phần thưởng ghi nhận từ registry:{' '}
                <strong>
                  +{npc.reward?.coins || 0} Xu · +{npc.reward?.exp || 0} EXP
                </strong>
                {rewardCard ? ` · Gắn lá bài “${rewardCard.name}” (${rewardCard.id})` : ''}.
              </p>
              <div className="vv-modal-foot">
                <button
                  type="button"
                  className="vv-btn-ghost"
                  onClick={() => {
                    setStep('quiz');
                    setQuizIdx(0);
                    setPicked(null);
                    setHintText('');
                  }}
                >
                  Chơi lại câu hỏi
                </button>
                <button type="button" className="vv-btn-primary" onClick={onClose}>
                  Tiếp tục khám phá Bến Vạn Sắc
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ChallengeModal({
  chapter,
  npc,
  hasRubbing,
  alreadySolved,
  alreadyPrinted,
  hints,
  onUseHint,
  onSwitchNight,
  onComplete,
  onOpenPress,
  onClose,
  playSound,
}) {
  const [step, setStep] = useState(alreadySolved ? 'done' : 'story'); // story | mechanic | quiz | done
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [hintText, setHintText] = useState('');

  if (!chapter && npc) {
    return (
      <CustomNpcModal
        npc={npc}
        alreadySolved={alreadySolved}
        hints={hints}
        onUseHint={onUseHint}
        onComplete={onComplete}
        onClose={onClose}
        playSound={playSound}
      />
    );
  }

  if (!chapter) return null;

  const currentQ = chapter.quiz[quizIdx];

  const askDragon = () => {
    if (hintText) return;
    if (hints <= 0) {
      setHintText('Hết lượt Hỏi Rồng Hồng rồi! Hãy bật Đêm đèn lồng (N) soi đủ 3 Dấu Mực Ẩn để nhận thêm +3 lượt nhé.');
      return;
    }
    const ok = onUseHint?.();
    if (!ok) return;
    playSound?.('ink');
    if (step === 'mechanic') {
      setHintText(chapter.mechanic.dragonHint);
    } else if (step === 'quiz' && currentQ) {
      setHintText(currentQ.hint);
    }
  };

  const handlePickOption = (idx) => {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === currentQ.correct) {
      playSound?.('chime');
    }
  };

  const nextQuiz = () => {
    setHintText('');
    if (picked !== currentQ.correct) {
      setPicked(null);
      return;
    }
    if (quizIdx + 1 < chapter.quiz.length) {
      setQuizIdx(quizIdx + 1);
      setPicked(null);
    } else {
      playSound?.('chime');
      onComplete?.(chapter.id);
      setStep('done');
    }
  };

  return (
    <div className="vv-modal-backdrop" role="dialog" aria-modal="true" aria-label={chapter.regionLabel}>
      <div className="vv-modal-card">
        <header className="vv-modal-head">
          <div className="vv-modal-kicker">
            <span>VIETVERSE · CHƯƠNG {chapter.code}</span>
            <h2>{chapter.regionLabel}</h2>
            <p>
              Người giữ chuyện: <strong>{chapter.npc.name}</strong> · {chapter.npc.role}
            </p>
          </div>
          <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </header>

        {/* Step Indicator */}
        <div className="vv-steps-bar">
          <span className={step === 'story' ? 'is-on' : 'is-done'}>1. Chuyện trạm</span>
          <span className={step === 'mechanic' ? 'is-on' : step === 'quiz' || step === 'done' ? 'is-done' : ''}>
            2. Thử thách
          </span>
          <span className={step === 'quiz' ? 'is-on' : step === 'done' ? 'is-done' : ''}>3. Kiểm chứng</span>
          <span className={step === 'done' ? 'is-on' : ''}>4. Bản khắc</span>
        </div>

        <div className="vv-modal-body">
          {step === 'story' && (
            <>
              <div className="vv-dialogue-list">
                {chapter.storyBeats.map((b, i) => (
                  <div key={i} className={`vv-dialogue-item${b.speaker.includes('Rồng') ? ' is-dragon' : ''}`}>
                    <strong>{b.speaker}</strong>
                    <p>{b.text}</p>
                  </div>
                ))}
              </div>

              <div className={`vv-clue-panel${hasRubbing ? ' is-found' : ''}`}>
                <div>
                  <strong>{hasRubbing ? `✓ Đã soi: ${chapter.nightClue.title}` : 'Manh mối Đèn Lồng ban đêm'}</strong>
                  <p>
                    {hasRubbing
                      ? chapter.nightClue.detail
                      : 'Bạn có thể bật Đêm đèn lồng (N) để soi Dấu Mực Ẩn trên bàn trạm này (+3 lượt Hỏi Rồng Hồng khi tìm đủ 3 dấu), hoặc bắt đầu thử thách ngay!'}
                  </p>
                </div>
                {!hasRubbing && (
                  <button
                    type="button"
                    className="vv-btn-ghost"
                    onClick={() => {
                      onSwitchNight?.();
                      onClose?.();
                    }}
                  >
                    Bật Đêm soi đèn
                  </button>
                )}
              </div>

              <div className="vv-modal-foot">
                <Link to={chapter.exploreUrl} target="_blank" rel="noreferrer" className="vv-btn-ghost">
                  Đọc hồ sơ Explore ↗
                </Link>
                <button type="button" className="vv-btn-primary" onClick={() => setStep('mechanic')}>
                  Bắt đầu thử thách →
                </button>
              </div>
            </>
          )}

          {step === 'mechanic' && (
            <>
              <h3 className="vv-stage-title">{chapter.mechanic.title}</h3>
              {chapter.mechanic.type === 'proofread' && (
                <ProofreadStage
                  mechanic={chapter.mechanic}
                  onFeedback={(k) => k === 'good' && playSound?.('chime')}
                  onSolved={() => {
                    setHintText('');
                    setStep('quiz');
                  }}
                />
              )}
              {chapter.mechanic.type === 'match' && (
                <MatchStage
                  mechanic={chapter.mechanic}
                  onFeedback={(k) => k === 'good' && playSound?.('chime')}
                  onSolved={() => {
                    setHintText('');
                    setStep('quiz');
                  }}
                />
              )}
              {chapter.mechanic.type === 'timeline' && (
                <TimelineStage
                  mechanic={chapter.mechanic}
                  onFeedback={(k) => k === 'good' && playSound?.('chime')}
                  onSolved={() => {
                    setHintText('');
                    setStep('quiz');
                  }}
                />
              )}

              {hintText && <div className="vv-dragon-hint">{hintText}</div>}

              <div className="vv-modal-foot">
                <button type="button" className="vv-btn-dragon" onClick={askDragon}>
                  Hỏi Rồng Hồng ({hints} lượt)
                </button>
                <Link to={chapter.exploreUrl} target="_blank" rel="noreferrer" className="vv-btn-ghost">
                  Tra tư liệu Explore ↗
                </Link>
              </div>
            </>
          )}

          {step === 'quiz' && currentQ && (
            <>
              <div className="vv-quiz-head">
                <span>
                  Câu kiểm chứng {quizIdx + 1}/{chapter.quiz.length}
                </span>
                <button type="button" className="vv-btn-dragon" onClick={askDragon}>
                  Hỏi Rồng Hồng ({hints})
                </button>
              </div>
              <h3 className="vv-quiz-q">{currentQ.q}</h3>
              <div className="vv-quiz-options">
                {currentQ.options.map((opt, idx) => {
                  let cls = 'vv-quiz-opt';
                  if (picked !== null) {
                    if (idx === currentQ.correct) cls += ' is-right';
                    else if (idx === picked) cls += ' is-wrong';
                  }
                  return (
                    <button key={idx} type="button" className={cls} onClick={() => handlePickOption(idx)}>
                      <i>{String.fromCharCode(65 + idx)}</i>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {hintText && <div className="vv-dragon-hint">{hintText}</div>}

              {picked !== null && (
                <div className={`vv-explain${picked === currentQ.correct ? ' is-right' : ' is-wrong'}`}>
                  <strong>{picked === currentQ.correct ? '✓ Chính xác!' : 'Chưa đúng — thử lại nhé!'}</strong>
                  <p>{currentQ.explain}</p>
                </div>
              )}

              <div className="vv-modal-foot">
                <Link to={chapter.exploreUrl} target="_blank" rel="noreferrer" className="vv-btn-ghost">
                  Xem nguồn Explore ↗
                </Link>
                {picked !== null && (
                  <button type="button" className="vv-btn-primary" onClick={nextQuiz}>
                    {picked !== currentQ.correct
                      ? 'Chọn lại đáp án'
                      : quizIdx + 1 < chapter.quiz.length
                        ? 'Câu tiếp theo →'
                        : 'Nhận Bản Khắc Gỗ →'}
                  </button>
                )}
              </div>
            </>
          )}

          {step === 'done' && (
            <div className="vv-done-panel">
              <div className="vv-done-seal">BẢN KHẮC ĐÃ XÁC MINH</div>
              <h3>{alreadyPrinted ? `Đã in lá bài: ${chapter.cardTitle}` : `Hoàn tất bản khắc ${chapter.provinceName}!`}</h3>
              <p>
                {alreadyPrinted
                  ? `Bạn đã dập triện lá bài này tại Xưởng In Vietverse. ${chapter.restoreDesc}`
                  : `An toàn mang bản khắc về Xưởng In Bản Sắc · Vietverse để thực hiện Nghi thức Dập Triện Rồng Vàng, nhận +20 Xu, +40 EXP và đánh thức cảnh sắc bến sông!`}
              </p>
              <div className="vv-modal-foot">
                <button type="button" className="vv-btn-ghost" onClick={() => { setStep('mechanic'); setQuizIdx(0); setPicked(null); }}>
                  Chơi lại thử thách
                </button>
                {!alreadyPrinted ? (
                  <button
                    type="button"
                    className="vv-btn-primary"
                    onClick={() => onOpenPress?.(chapter.id)}
                  >
                    Dập Triện In Bài Ngay →
                  </button>
                ) : (
                  <button type="button" className="vv-btn-primary" onClick={onClose}>
                    Tiếp tục khám phá Bến Vạn Sắc
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
