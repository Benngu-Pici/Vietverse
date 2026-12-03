import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { canAccessMistIsland, countHeritageSeals, HERITAGE_SEALS, mistProgressText } from '../content/chapters';
import { Link } from 'react-router-dom';
import { getArLink } from '../content/sealCards';
import { REWARD_PER_CARD } from '../progress/useHarborProgress';

// Generate a high-resolution 1080x1350 museum-editorial Vietverse Keepsake PNG for social sharing
async function downloadKeepsakeCard(chapter, playerName) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Giấy Dó warm background + subtle paper grain
  ctx.fillStyle = '#f5efe4';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(28, 21, 19, 0.025)';
  for (let y = 24; y < H; y += 28) {
    for (let x = 24; x < W; x += 28) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Outer Lacquer + Inner Antique Bronze architectural borders
  ctx.strokeStyle = '#8e191b';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = '#9c7a3c';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // Header Brand Wordmark
  ctx.fillStyle = '#8e191b';
  ctx.textAlign = 'center';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('VIETVERSE', W / 2, 134);
  ctx.fillStyle = '#9c7a3c';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('BẾN VẠN SẮC  ·  BỘ SƯU TẬP BẢN SẮC VIỆT', W / 2, 174);

  // Load real Vietverse card artwork
  const drawCardArt = () =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const cw = 470;
        const ch = 660;
        const cx = (W - cw) / 2;
        const cy = 220;
        ctx.save();
        ctx.shadowColor = 'rgba(28,21,19,0.22)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 16;
        ctx.fillStyle = '#faf7f0';
        ctx.fillRect(cx - 10, cy - 10, cw + 20, ch + 20);
        ctx.restore();
        ctx.drawImage(img, cx, cy, cw, ch);
        ctx.strokeStyle = '#9c7a3c';
        ctx.lineWidth = 4;
        ctx.strokeRect(cx - 10, cy - 10, cw + 20, ch + 20);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = chapter.cardImage;
    });

  await drawCardArt();

  // Official Lacquer Red Wax Seal Stamp on top-right corner of card
  ctx.save();
  ctx.translate(W / 2 + 215, 265);
  ctx.rotate(0.14);
  ctx.fillStyle = '#8e191b';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e7cf9d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#faf7f0';
  ctx.font = '700 20px sans-serif';
  ctx.fillText('ĐÃ DẬP TRIỆN', 0, -8);
  ctx.fillStyle = '#e7cf9d';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`CHƯƠNG ${chapter.code}`, 0, 22);
  ctx.restore();

  // Card Title & Province Heritage Caption
  ctx.fillStyle = '#1c1513';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText(chapter.cardTitle, W / 2, 970);

  ctx.fillStyle = '#8e191b';
  ctx.font = '600 26px sans-serif';
  ctx.fillText(`${chapter.provinceName}  ·  ${chapter.cardSubtitle}`, W / 2, 1020);

  // Subtle bronze divider
  ctx.strokeStyle = 'rgba(156, 122, 60, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 1068);
  ctx.lineTo(W - 220, 1068);
  ctx.stroke();

  // Player attribution & brand footer
  ctx.fillStyle = '#52433d';
  ctx.font = '600 26px sans-serif';
  ctx.fillText(`Người giữ ký ức: ${playerName || 'Nhà Khám Phá'}`, W / 2, 1128);

  const dateStr = new Date().toLocaleDateString('vi-VN');
  ctx.fillStyle = '#7d6d64';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(`Khôi phục tại Bến Vạn Sắc · ${dateStr}`, W / 2, 1172);

  ctx.fillStyle = '#8e191b';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('“Học để hiểu — Hiểu để tự hào”  ·  vietverse.vn', W / 2, 1252);

  const link = document.createElement('a');
  link.download = `vietverse-ban-sac-${chapter.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function HeritageSealBoard({ progress, onPlace }) {
  const found = countHeritageSeals(progress.heritageSeals);
  const placed = countHeritageSeals(progress.placedSeals);
  return (
    <section className="vv-heritage-seals" aria-label="Bảy Mảnh Ấn Bản Sắc">
      <div className="vv-heritage-status" role="status">
        <strong>{found}/{HERITAGE_SEALS.length} đã thu thập · {placed}/{HERITAGE_SEALS.length} đã đặt</strong>
        <span>{canAccessMistIsland(progress) ? 'Đảo Sương Mù đã mở lối cập bến.' : `Mở Đảo Sương Mù · ${mistProgressText(progress)}`}</span>
      </div>
      <ol className="vv-heritage-list">
        {HERITAGE_SEALS.map(({ id, seal, name, image, thumb, source }) => {
          const collected = progress.heritageSeals[id];
          const installed = progress.placedSeals[id];
          return (
            <li key={id} data-seal={id} data-placed={Boolean(installed)}>
              {collected
                ? <img src={thumb || image} alt="" loading="lazy" decoding="async" />
                : <span className="vv-heritage-placeholder" aria-hidden="true">{seal}</span>}
              <div>
                <strong>{seal}. {name}</strong>
                <span>{installed ? 'Đã đặt vào Trống Đồng' : collected ? 'Sẵn sàng đặt' : source}</span>
              </div>
              {onPlace && collected && !installed && (
                <button type="button" className="vv-btn-secondary" aria-label={`Đặt Mảnh Ấn ${seal} · ${name}`} onClick={() => onPlace(id)}>
                  Đặt ấn
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function SealStationModal({ source, progress, onPlace, onPrint, onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previous = document.activeElement;
    const main = element.closest('main');
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      const target = previous?.isConnected && previous !== document.body ? previous : main;
      target?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={dialog} className="vv-modal-card vv-seal-station" aria-labelledby="harbor-seal-title"
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="vv-modal-head">
        <div className="vv-modal-kicker">
          <h2 id="harbor-seal-title">{source === 'press' ? 'Bàn Triện Vietverse' : 'Quảng Trường Trống Đồng'}</h2>
          <p>Đặt Mảnh Ấn đã thu thập vào từng hốc trên mặt Trống Đồng.</p>
        </div>
        <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng">✕</button>
      </header>
      <div className="vv-modal-body">
        <HeritageSealBoard progress={progress} onPlace={onPlace} />
      </div>
      {onPrint && (
        <footer className="vv-modal-foot vv-seal-station-footer">
          <button type="button" className="vv-btn-primary" onClick={onPrint}>Mở Nghi thức Dập Triện In Bài</button>
        </footer>
      )}
    </dialog>
  );
}

export default function StampRitualModal({
  chapter,
  alreadyPrinted,
  playerName,
  onMintComplete,
  onClose,
  playSound,
}) {
  const [phase, setPhase] = useState(alreadyPrinted ? 'minted' : 'ready'); // ready | pressing | minted
  const [holdPct, setHoldPct] = useState(0);
  const [firstTimeReward, setFirstTimeReward] = useState(!alreadyPrinted);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [exporting, setExporting] = useState(false);
  const rafRef = useRef(0);
  const holdStartRef = useRef(0);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  if (!chapter) return null;

  const completeStamp = async () => {
    cancelAnimationFrame(rafRef.current);
    setHoldPct(100);
    setPhase('minted');
    playSound?.('stamp');
    const granted = await onMintComplete?.(chapter.id);
    setFirstTimeReward(Boolean(granted));
  };

  const startHold = () => {
    if (phase === 'minted') return;
    setPhase('pressing');
    holdStartRef.current = performance.now();
    const tick = (now) => {
      const pct = Math.min(100, ((now - holdStartRef.current) / 850) * 100);
      setHoldPct(pct);
      if (pct >= 100) {
        completeStamp();
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const cancelHold = () => {
    if (phase === 'minted') return;
    cancelAnimationFrame(rafRef.current);
    setPhase('ready');
    setHoldPct(0);
  };

  const handleCardMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -ny * 14, ry: nx * 16 });
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      await downloadKeepsakeCard(chapter, playerName);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="vv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Nghi thức Dập Triện In Bài">
      <div className="vv-modal-card vv-modal-card--ritual">
        <header className="vv-modal-head">
          <div className="vv-modal-kicker">
            <span>XƯỞNG IN BẢN SẮC · VIETVERSE</span>
            <h2>{phase === 'minted' ? chapter.cardTitle : 'Nghi Thức Dập Triện Rồng Vàng'}</h2>
            <p>{phase === 'minted' ? `${chapter.provinceName} · ${chapter.cardSubtitle}` : 'Giữ nút Ấn Triện để dập mực son lên tờ giấy dó.'}</p>
          </div>
          <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </header>

        <div className="vv-modal-body">
          {phase !== 'minted' ? (
            <div className="vv-press-stage">
              <div className={`vv-press-paper${phase === 'pressing' ? ' is-pressing' : ''}`}>
                <div className="vv-press-ink-bloom" style={{ transform: `scale(${0.2 + (holdPct / 100) * 0.95})`, opacity: 0.15 + (holdPct / 100) * 0.8 }} />
                <span className="vv-press-watermark">VIETVERSE · CHƯƠNG {chapter.code}</span>
                <strong>{chapter.cardTitle}</strong>
                <em>{chapter.provinceName}</em>
              </div>

              <button
                type="button"
                className={`vv-seal-btn${phase === 'pressing' ? ' is-pressing' : ''}`}
                onPointerDown={startHold}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    completeStamp();
                  }
                }}
              >
                <span className="vv-seal-ring" style={{ '--pct': `${holdPct}%` }} />
                <span className="vv-seal-core">
                  <strong>ẤN TRIỆN</strong>
                  <small>{phase === 'pressing' ? `${Math.round(holdPct)}%` : 'Nhấn & giữ'}</small>
                </span>
              </button>
            </div>
          ) : (
            <div className="vv-minted-layout">
              <div
                className="vv-tilt-card"
                onMouseMove={handleCardMove}
                onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
                style={{ transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
              >
                <img src={chapter.cardThumb || chapter.cardImage} alt={chapter.cardTitle} loading="lazy" decoding="async" />
                <div className="vv-card-verified">VIETVERSE · ĐÃ XÁC MINH</div>
              </div>

              <div className="vv-minted-info">
                {firstTimeReward && (
                  <div className="vv-reward-strip">
                    <span>+{REWARD_PER_CARD.coins} Xu</span>
                    <span>+{REWARD_PER_CARD.exp} EXP</span>
                    <span>+{REWARD_PER_CARD.hints} Lượt Hỏi Rồng</span>
                  </div>
                )}

                <div className="vv-restore-banner">
                  <strong>Bến Vạn Sắc vừa hồi sinh · {chapter.restoreTitle}</strong>
                  <p>{chapter.restoreDesc}</p>
                </div>

                <div className="vv-brand-actions">
                  <button type="button" className="vv-btn-primary" onClick={handleDownload} disabled={exporting}>
                    {exporting ? 'Đang tạo thẻ…' : 'Tải Thẻ Kỷ Niệm Vietverse (PNG)'}
                  </button>
                  <div className="vv-brand-row">
                    <Link to={chapter.exploreUrl} className="vv-btn-ghost">
                      Đọc sâu trên Explore →
                    </Link>
                    <Link to={getArLink(chapter.seal)} className="vv-btn-ghost">
                      Quét Thẻ AR →
                    </Link>
                  </div>
                  <button type="button" className="vv-btn-secondary" onClick={onClose}>
                    Trở lại ngắm Bến Vạn Sắc
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
