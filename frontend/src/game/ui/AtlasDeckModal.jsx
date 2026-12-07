import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ATLAS_ENTRIES, CHAPTERS, countHeritageSeals, HERITAGE_SEALS } from '../content/chapters';
import { HeritageSealBoard } from './StampRitualModal';
import { unlockedNotes } from '../content/cultureNotes';

export default function AtlasDeckModal({
  initialTab = 'deck',
  progress,
  userInfo,
  onSelectChapter,
  onOpenPress,
  onReadNote,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab); // deck | atlas
  const [query, setQuery] = useState('');
  const [noteId, setNoteId] = useState(null);
  const notes = useMemo(() => unlockedNotes(progress), [progress]);
  const note = notes.find(({ id }) => id === noteId);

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
          <button type="button" className={tab === 'notes' ? 'is-active' : ''} onClick={() => setTab('notes')}>
            Sổ Tay Bản Sắc
          </button>
        </div>

        <div className="vv-modal-body">
          {tab === 'notes' ? (
            <section className="harbor-culture-notes">
              {notes.length ? <div className="harbor-bag-actions">
                {notes.map(({ id, title }) => <button key={id} type="button"
                  className="harbor-home" aria-pressed={noteId === id}
                  onClick={() => { setNoteId(id); onReadNote?.(id); }}>
                  {progress.cultureRead?.[id] ? '✓ ' : ''}{title}
                </button>)}
              </div> : <p>Mở một lá bài hoặc Mảnh Ấn để đọc ghi chép đầu tiên.</p>}
              {note && <article className="harbor-culture-note">
                <h3>{note.title}</h3>
                <p>{note.summary}</p>
                <p>{note.discovery}</p>
                <Link to={note.url} className="vv-btn-ghost">Đọc thêm về {note.region} ↗</Link>
              </article>}
            </section>
          ) : tab === 'seals' ? <HeritageSealBoard progress={progress} /> : tab === 'deck' ? (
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
