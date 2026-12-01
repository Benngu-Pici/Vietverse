import React, { useEffect, useRef } from 'react';
import { FISH, FISHING_DURATION, MEMORY_BOTTLE, POTTERY, fishingNeedle } from '../content/fishing';
import HarborActivityDialog from './HarborActivityDialog';

export default function FishingBar({ cast, onReel, onCancel }) {
  const needleRef = useRef(null);

  useEffect(() => {
    let frame;
    function animate(now) {
      if (!needleRef.current) return;
      const elapsed = (now - cast.startedAt) / 1000;
      const position = fishingNeedle(elapsed);
      needleRef.current.style.left = `${position * 100}%`;
      if (elapsed < FISHING_DURATION) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [cast]);

  return (
    <section className="harbor-activity-panel" aria-label="Câu cá">
      <strong>Câu cá</strong>
      <p>Kéo cần khi vạch tới vùng xanh.</p>
      <div className="harbor-fishing-track" aria-hidden="true">
        <div className="harbor-fishing-zone" style={{ left: `${cast.min * 100}%`, width: `${(cast.max - cast.min) * 100}%` }} />
        <div ref={needleRef} className="harbor-fishing-needle" />
      </div>
      <div className="harbor-activity-actions">
        <button type="button" className="harbor-emote-btn is-active" onClick={onReel}>Kéo cần <kbd>F</kbd></button>
        <button type="button" className="harbor-emote-btn" onClick={onCancel}>Thu phao</button>
      </div>
    </section>
  );
}

export function FishingJournal({ counts, species, onClose }) {
  return (
    <HarborActivityDialog titleId="harbor-fishing-title" title={`Sổ cá · ${species}/${FISH.length} loài`} onClose={onClose}>
      <ul className="harbor-activity-list">
        {FISH.map(({ id, name }) => (
          <li key={id}><span>{name}</span><strong>{counts[id] || 'Chưa bắt'}</strong></li>
        ))}
      </ul>
      {counts[POTTERY.id] > 0 && <p>{POTTERY.name} · {counts[POTTERY.id]}</p>}
      {counts[MEMORY_BOTTLE.id] > 0 && (
        <section>
          <h3>{MEMORY_BOTTLE.name}</h3>
          <p>{MEMORY_BOTTLE.story}</p>
          <a href={MEMORY_BOTTLE.exploreUrl} target="_blank" rel="noreferrer">Đọc hồ sơ Gia Định trên Vietverse Explore ↗</a>
        </section>
      )}
    </HarborActivityDialog>
  );
}
