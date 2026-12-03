import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ATLAS_ENTRIES, CHAPTERS, countHeritageSeals, HERITAGE_SEALS } from '../content/chapters';
import { HeritageSealBoard } from './StampRitualModal';

export default function AtlasDeckModal({
  initialTab = 'deck',
  progress,
  userInfo,
  onSelectChapter,
  onOpenPress,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab); // deck | atlas
  const [query, setQuery] = useState('');

  const printedCount = CHAPTERS.filter((c) => progress.printed[c.id]).length;
  const rubbingCount = CHAPTERS.filter((c) => progress.rubbings[c.id]).length;

  const filteredAtlas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ATLAS_ENTRIES;
    return ATLAS_ENTRIES.filter((a) => a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="vv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Bộ Bài và Địa Đồ Vietverse">
      <div className="vv-modal-card vv-modal-card--wide">
        <header className="vv-modal-head">
          <div className="vv-modal-kicker">
            <span>VIETVERSE · BỘ SƯU TẬP BẢN SẮC VIỆT</span>
            <h2>Địa Đồ 36 Vùng Đất & Bộ Bài Ký Ức</h2>
            <p>
              Đã in <strong>{printedCount}/{CHAPTERS.length}</strong> lá MVP · Dấu Mực Ẩn:{' '}
              <strong>{rubbingCount}/3</strong> · Lượt Rồng Hồng: <strong>{progress.hints}</strong>
              {userInfo?.uid && (
                <>
                  {' '}
                  · Ví: <strong>{userInfo.coins} Xu</strong>
                </>
              )}
            </p>
          </div>
          <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </header>

        <div className="vv-tabs">
          <button type="button" className={tab === 'deck' ? 'is-active' : ''} onClick={() => setTab('deck')}>
            Bộ Bài Bản Sắc ({printedCount}/{CHAPTERS.length})
          </button>
          <button type="button" className={tab === 'seals' ? 'is-active' : ''} onClick={() => setTab('seals')}>
            Mảnh Ấn ({countHeritageSeals(progress.heritageSeals)}/{HERITAGE_SEALS.length})
          </button>
          <button type="button" className={tab === 'atlas' ? 'is-active' : ''} onClick={() => setTab('atlas')}>
            Địa Đồ 36 Tỉnh Thành & Hải Đảo
          </button>
        </div>

        <div className="vv-modal-body">
          {tab === 'seals' ? <HeritageSealBoard progress={progress} /> : tab === 'deck' ? (
            <div className="vv-deck-grid">
              {CHAPTERS.map((ch) => {
                const printed = Boolean(progress.printed[ch.id]);
                const solved = Boolean(progress.solved[ch.id]);
                const rubbing = Boolean(progress.rubbings[ch.id]);
                return (
                  <article key={ch.id} className={`vv-deck-item${printed ? ' is-printed' : ''}`}>
                    <div className="vv-deck-thumb">
                      <img src={ch.cardThumb || ch.cardImage} alt={ch.cardTitle} loading="lazy" decoding="async" />
                      <span className="vv-deck-badge">
                        {printed ? 'ĐÃ IN BÀI' : solved ? 'CHỜ DẬP TRIỆN' : 'SƯƠNG CHE PHỦ'}
                      </span>
                    </div>
                    <div className="vv-deck-meta">
                      <small>
                        CHƯƠNG {ch.code} · {ch.provinceName}
                      </small>
                      <h3>{ch.cardTitle}</h3>
                      <p>{printed ? ch.restoreDesc : ch.npc.greeting}</p>
                      <div className="vv-deck-tags">
                        <span className={rubbing ? 'is-ok' : ''}>{rubbing ? '✓ Dấu Mực Đêm' : '○ Chưa soi đèn'}</span>
                        <span className={solved ? 'is-ok' : ''}>{solved ? '✓ Bản Khắc Gỗ' : '○ Thử thách'}</span>
                      </div>
                      <div className="vv-deck-actions">
                        {printed ? (
                          <>
                            <button type="button" className="vv-btn-primary" onClick={() => onOpenPress?.(ch.id)}>
                              Xem & Tải Thẻ PNG
                            </button>
                            <Link to={ch.exploreUrl} className="vv-btn-ghost">
                              Explore ↗
                            </Link>
                          </>
                        ) : solved ? (
                          <button type="button" className="vv-btn-primary" onClick={() => onOpenPress?.(ch.id)}>
                            Dập Triện In Bài →
                          </button>
                        ) : (
                          <button type="button" className="vv-btn-primary" onClick={() => onSelectChapter?.(ch.id)}>
                            Gặp {ch.npc.name} →
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="vv-atlas-wrap">
              <input
                type="search"
                className="vv-atlas-search"
                placeholder="Tìm trong 34 tỉnh thành, Quần đảo Hoàng Sa, Trường Sa…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="vv-atlas-grid">
                {filteredAtlas.map((item) => {
                  const isMvp = Boolean(item.chapterId);
                  const isPrinted = isMvp && Boolean(progress.printed[item.chapterId]);
                  return (
                    <div key={item.id} className={`vv-atlas-tile${isMvp ? ' is-mvp' : ''}${isPrinted ? ' is-printed' : ''}`}>
                      <div className="vv-atlas-top">
                        <strong>{item.name}</strong>
                        <span>{isPrinted ? 'Đã in' : isMvp ? 'Đang mở' : 'Sắp mở'}</span>
                      </div>
                      {item.description && <small>{item.description}</small>}
                      <div className="vv-atlas-foot">
                        {isMvp ? (
                          <button
                            type="button"
                            className="vv-link-btn"
                            onClick={() => {
                              onSelectChapter?.(item.chapterId);
                            }}
                          >
                            {isPrinted ? 'Xem lại trạm →' : 'Vào thử thách →'}
                          </button>
                        ) : (
                          <Link to={item.exploreUrl} className="vv-link-btn">
                            Đọc trước trên Explore ↗
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
