import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HERITAGE_SEALS } from '../content/chapters';

const WIDTH = 1080;
const HEIGHT = 1350;
const TITLE = 'Hộ Chiếu Nhà Thám Hiểm';
const SEAL_TEXT = 'BẾN VẠN SẮC';
const FILE_NAME = 'vietverse-ho-chieu-nha-tham-hiem.png';
const NO_BADGES = [];

function drawPassport(canvas, name, stats, placedSeals, badges) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  const style = getComputedStyle(canvas);
  const token = (key) => style.getPropertyValue(`--vv-${key}`).trim();
  const paper = token('paper-light');
  const ink = token('ink');
  const lacquer = token('lacquer');
  const bronze = token('bronze');
  const serif = token('font-serif');
  const sans = token('font-sans');

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = bronze;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, WIDTH - 72, HEIGHT - 72);
  ctx.strokeRect(49, 49, WIDTH - 98, HEIGHT - 98);

  ctx.fillStyle = lacquer;
  ctx.fillRect(49, 49, WIDTH - 98, 278);
  ctx.fillStyle = paper;
  ctx.font = `700 90px ${serif}`;
  ctx.fillText('VIETVERSE', 92, 177);
  ctx.font = `600 30px ${sans}`;
  ctx.fillText('QUẦN ĐẢO BẾN VẠN SẮC', 95, 240);

  ctx.strokeStyle = token('bronze-light');
  ctx.lineWidth = 2;
  const medallionX = 860;
  const medallionY = 188;
  for (const radius of [83, 70, 51]) {
    ctx.beginPath();
    ctx.arc(medallionX, medallionY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const radius = i % 2 === 0 ? 48 : 20;
    ctx.lineTo(medallionX + radius * Math.sin(angle), medallionY - radius * Math.cos(angle));
  }
  ctx.closePath();
  ctx.fillStyle = token('bronze-light');
  ctx.fill();

  ctx.fillStyle = lacquer;
  ctx.font = `700 57px ${serif}`;
  ctx.fillText(TITLE, 95, 435, 890);
  ctx.fillStyle = ink;
  ctx.font = `700 62px ${serif}`;
  ctx.fillText(name, 95, 531, 890);

  ctx.strokeStyle = bronze;
  ctx.fillStyle = token('paper');
  for (const [i, { label, value }] of stats.entries()) {
    const x = 95 + (i % 2) * 457;
    const y = 620 + Math.floor(i / 2) * 182;
    ctx.fillStyle = token('paper');
    ctx.fillRect(x, y, 433, 158);
    ctx.strokeRect(x, y, 433, 158);
    ctx.fillStyle = ink;
    ctx.font = `600 26px ${sans}`;
    ctx.fillText(label, x + 24, y + 46);
    ctx.fillStyle = lacquer;
    ctx.font = `700 49px ${serif}`;
    ctx.fillText(value, x + 24, y + 113, 385);
  }

  ctx.fillStyle = ink;
  ctx.font = `600 24px ${sans}`;
  ctx.fillText('MẢNH ẤN ĐÃ ĐẶT', 95, 1062);
  ctx.textAlign = 'center';
  HERITAGE_SEALS.forEach(({ id, seal }, index) => {
    const x = 122 + index * 66;
    ctx.beginPath();
    ctx.arc(x, 1125, 27, 0, Math.PI * 2);
    if (placedSeals[id]) {
      ctx.fillStyle = lacquer;
      ctx.fill();
    } else {
      ctx.stroke();
    }
    ctx.fillStyle = placedSeals[id] ? paper : ink;
    ctx.fillText(String(seal), x, 1134);
  });

  ctx.save();
  ctx.translate(874, 1134);
  ctx.rotate(-0.13);
  ctx.strokeStyle = lacquer;
  ctx.lineWidth = 5;
  ctx.strokeRect(-102, -64, 204, 128);
  ctx.lineWidth = 2;
  ctx.strokeRect(-94, -56, 188, 112);
  ctx.fillStyle = lacquer;
  ctx.font = `700 27px ${serif}`;
  ctx.fillText(SEAL_TEXT, 0, -9);
  ctx.font = `600 22px ${sans}`;
  ctx.fillText('VIETVERSE', 0, 26);
  ctx.restore();
  ctx.textAlign = 'start';

  if (badges.length) {
    ctx.fillStyle = ink;
    ctx.fillText('HUY HIỆU', 95, 1220);
    ctx.textAlign = 'center';
    badges.forEach(({ mark }, i) => {
      const x = 120 + i * 66;
      ctx.beginPath();
      ctx.arc(x, 1270, 23, 0, Math.PI * 2);
      ctx.fillStyle = lacquer;
      ctx.fill();
      ctx.fillStyle = paper;
      ctx.fillText(mark, x, 1278);
    });
    ctx.textAlign = 'start';
  }
}

export default function PassportModal({
  playerName, treasureCount, cardCount, fishSpecies, bestRaceSec, placedSeals, badges = NO_BADGES, onClose,
}) {
  const dialog = useRef(null);
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const name = String(playerName || '').trim() || 'Nhà Khám Phá';
  const stats = useMemo(() => [
    { label: 'Kho báu', value: treasureCount },
    { label: 'Lá bài Bản Sắc', value: cardCount },
    { label: 'Loài cá', value: fishSpecies },
    { label: 'Kỷ lục đua thuyền', value: bestRaceSec === null ? 'Chưa có' : `${bestRaceSec.toFixed(2)} giây` },
  ], [treasureCount, cardCount, fishSpecies, bestRaceSec]);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previous = document.activeElement;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    let active = true;
    setReady(false);
    setError('');
    const element = canvas.current;
    const style = getComputedStyle(element);
    const fonts = document.fonts;
    const serif = style.getPropertyValue('--vv-font-serif').trim();
    const sans = style.getPropertyValue('--vv-font-sans').trim();
    const faceLoads = fonts ? [
      fonts.load(`700 62px ${serif}`, `${TITLE} ${name} ${SEAL_TEXT} VIETVERSE 0123456789. giây Chưa có`),
      fonts.load(`600 30px ${sans}`, `QUẦN ĐẢO ${SEAL_TEXT} MẢNH ẤN ĐÃ ĐẶT ${stats.map(({ label }) => label).join(' ')}`),
    ] : [];
    Promise.allSettled(faceLoads).then(() => {
      if (!active) return;
      try {
        drawPassport(element, name, stats, placedSeals, badges);
        setReady(true);
      } catch {
        setError('Chưa thể tạo bản xem trước Hộ chiếu.');
      }
    });
    return () => { active = false; };
  }, [name, stats, placedSeals, badges]);

  const download = async () => {
    setExporting(true);
    setError('');
    const element = canvas.current;
    try {
      const blob = await new Promise((resolve) => element.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG encoding failed');
      if (!element.isConnected) return;
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = FILE_NAME;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      if (element.isConnected) setError('Chưa thể tải Hộ chiếu. Hãy thử lại.');
    } finally {
      if (element.isConnected) setExporting(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      className="vv-modal-card vv-modal-card--ritual vv-passport-dialog"
      aria-labelledby="passport-title"
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <header className="vv-modal-head">
        <div className="vv-modal-kicker">
          <h2 id="passport-title">{TITLE} Vietverse</h2>
          <p>{name}</p>
        </div>
        <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng">✕</button>
      </header>
      <div className="vv-modal-body vv-passport-layout">
        <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" />
        <div className="vv-passport-info">
          <dl>
            {stats.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          {badges.length > 0 && <ul aria-label="Huy hiệu đã nhận">
            {badges.map(({ id, name }) => <li key={id}>{name}</li>)}
          </ul>}
          <button type="button" className="vv-btn-primary" disabled={!ready || exporting} onClick={download}>
            {exporting ? 'Đang tạo ảnh…' : 'Tải Hộ chiếu PNG'}
          </button>
          <small>1080 × 1350 px</small>
          {error && <p role="alert">{error}</p>}
          <nav aria-label="Tiếp tục khám phá Vietverse">
            <Link to="/explore" className="vv-btn-ghost">Explore</Link>
            <Link to="/ar" className="vv-btn-ghost">AR</Link>
            <Link to="/profile" className="vv-btn-ghost">Hồ sơ</Link>
          </nav>
        </div>
      </div>
    </dialog>
  );
}
