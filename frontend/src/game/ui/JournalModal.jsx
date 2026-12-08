import React, { useState } from 'react';
import { HERITAGE_SEALS } from '../content/chapters';
import { BADGES } from '../content/badges';

const CHAPTERS = [
  { num: 1, title: 'Phút đầu ở Làng Bến', desc: 'Làm quen Cầu Vòm, Trống Đồng và các nhân vật giữ ký ức.' },
  { num: 2, title: 'Gom Mảnh Ấn', desc: 'Khám phá Đồi Trúc, Vịnh San Hô, Chợ Nổi và thắp Hải Đăng Đông.' },
  { num: 3, title: 'Qua màn sương', desc: 'Vén Sương Lãng Quên, đặt chân lên Miếu Cổ Rồng Lạc Hồng.' },
  { num: 4, title: 'Lễ hội Bến Vạn Sắc', desc: 'Khai ấn hoàn chỉnh, thắp sáng đêm hoa đăng toàn quần đảo.' },
];

const BOOK_TABS = [
  { id: 'journey', label: 'Hành Trình', mark: 'I' },
  { id: 'seals', label: 'Ấn & Huy Hiệu', mark: 'II' },
  { id: 'library', label: 'Tủ Sổ Sách', mark: 'III' },
];

export default function JournalModal({
  goal,
  seals = 0,
  treasures = 0,
  fish = 0,
  progress = {},
  earnedBadgeList = [],
  onPin,
  onClose,
  errands,
  onNotes,
  onOpenWorldMap,
  onOpenAtlas,
  onOpenTreasureMap,
  onOpenFishingJournal,
  onOpenPassport,
}) {
  const [page, setPage] = useState('journey');
  const earnedIds = new Set(earnedBadgeList.map((b) => b.id));
  const heritageSeals = progress?.heritageSeals || {};
  const placedSeals = progress?.placedSeals || {};

  return (
    <div
      className="vv-modal-backdrop harbor-book-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="harbor-journey-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="harbor-book-shell">
        {/* Top Bookmark Ribbon Tabs */}
        <nav className="harbor-book-tabs" role="tablist" aria-label="Trang Sổ Hành Trình">
          {BOOK_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={page === tab.id}
              className={`harbor-book-ribbon${page === tab.id ? ' is-active' : ''}`}
              onClick={() => setPage(tab.id)}
            >
              <em>{tab.mark}</em>
              <span>{tab.label}</span>
            </button>
          ))}
          <button
            type="button"
            className="harbor-book-close"
            onClick={onClose}
            aria-label="Đóng Sổ Hành Trình"
            title="Đóng sổ (Tab hoặc Esc)"
          >
            Đóng <kbd>Tab</kbd>
          </button>
        </nav>

        {/* Open Hardcover Book Cover + Spine + Pages */}
        <article className="harbor-book-cover">
          <div className="harbor-book-spread">
            <div className="harbor-book-spine" aria-hidden="true" />

            {page === 'journey' && (
              <>
                {/* Left Page: Chronicle Roadmap */}
                <section className="harbor-book-page harbor-book-page--left" aria-label="Lộ trình 4 hồi">
                  <header className="harbor-book-page-head">
                    <span className="harbor-book-kicker">NHẬT KÝ THÁM HIỂM · VIETVERSE</span>
                    <h2 id="harbor-journey-title">Sổ Hành Trình</h2>
                    <p className="harbor-journal-counts">
                      {seals}/7 Mảnh Ấn · {treasures}/15 kho báu · {fish}/8 loài cá
                    </p>
                  </header>

                  <div className="harbor-book-meters">
                    <div className="harbor-book-meter">
                      <div><span>Mảnh Ấn Di Sản</span><strong>{seals}/7</strong></div>
                      <span className="harbor-book-track"><i style={{ width: `${Math.min(100, (seals / 7) * 100)}%` }} /></span>
                    </div>
                    <div className="harbor-book-meter">
                      <div><span>Kho Báu Quần Đảo</span><strong>{treasures}/15</strong></div>
                      <span className="harbor-book-track"><i style={{ width: `${Math.min(100, (treasures / 15) * 100)}%` }} /></span>
                    </div>
                    <div className="harbor-book-meter">
                      <div><span>Loài Cá Thu Thập</span><strong>{fish}/8</strong></div>
                      <span className="harbor-book-track"><i style={{ width: `${Math.min(100, (fish / 8) * 100)}%` }} /></span>
                    </div>
                  </div>

                  <ol className="harbor-journey harbor-book-chapters">
                    {CHAPTERS.map((ch) => {
                      const isCurrent = ch.num === goal.chapter;
                      const isDone = ch.num < goal.chapter || (ch.num === 4 && goal.id === 'festival');
                      return (
                        <li
                          key={ch.num}
                          className={`harbor-book-chapter${isCurrent ? ' is-current' : ''}${isDone ? ' is-done' : ''}`}
                          aria-current={isCurrent ? 'step' : undefined}
                        >
                          <span className="harbor-book-seal">{isDone ? '✓' : ch.num}</span>
                          <div>
                            <strong>Hồi {ch.num} · {ch.title}</strong>
                            <p>{isCurrent ? goal.title : ch.desc}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                  <footer className="harbor-book-folio">Trang 1</footer>
                </section>

                {/* Right Page: Active Objective & Daily Errands */}
                <section className="harbor-book-page harbor-book-page--right" aria-label="Mục tiêu & Lời nhờ của Bến">
                  <div className="harbor-book-objective">
                    <span className="harbor-book-kicker">MỤC TIÊU HIỆN TẠI · HỒI {goal.chapter}</span>
                    <h3>{goal.title}</h3>
                    <div className="harbor-book-obj-actions">
                      <button
                        className="vv-btn-primary"
                        type="button"
                        onClick={() => {
                          onPin(goal);
                          onClose();
                        }}
                      >
                        Ghim lên bản đồ
                      </button>
                      {onOpenWorldMap && (
                        <button
                          className="vv-btn-secondary"
                          type="button"
                          onClick={() => {
                            onPin(goal);
                            onClose();
                            onOpenWorldMap();
                          }}
                        >
                          Xem trên Hải Đồ
                        </button>
                      )}
                    </div>
                  </div>

                  {errands ? (
                    <section className="harbor-book-errands">
                      <div className="harbor-book-section-head">
                        <h3>Lời nhờ của Bến</h3>
                        <span>Hôm nay</span>
                      </div>
                      <ul className="harbor-book-checklist">
                        {errands.tasks.map(({ id, title }) => {
                          const done = Boolean(errands.done[id]);
                          return (
                            <li key={id} className={done ? 'is-done' : ''}>
                              <span className="harbor-book-check" aria-hidden="true">{done ? '✓' : ''}</span>
                              <span>{title}</span>
                              {id === 'card' && !done && (
                                <button className="vv-link-btn" type="button" onClick={onNotes}>
                                  Mở sổ tay
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      <p className="harbor-book-note">
                        {errands.rewarded
                          ? 'Đã nhận một lượt hỏi Rồng Hồng hôm nay.'
                          : 'Hoàn tất ba việc để nhận một lượt hỏi Rồng Hồng.'}
                      </p>
                    </section>
                  ) : (
                    <section className="harbor-book-errands">
                      <div className="harbor-book-section-head">
                        <h3>Chỉ dẫn 5 Vùng Đảo</h3>
                        <span>Hải Đồ</span>
                      </div>
                      <ul className="harbor-book-checklist">
                        <li><span className="harbor-book-check" aria-hidden="true">1</span><span><strong>Làng Bến:</strong> Trống Đồng, Xưởng In & Sạp Làng</span></li>
                        <li><span className="harbor-book-check" aria-hidden="true">2</span><span><strong>Đồi Trúc Bắc:</strong> 3 Trụ Đèn Đá & Đài Vọng Cảnh</span></li>
                        <li><span className="harbor-book-check" aria-hidden="true">3</span><span><strong>Hải Đăng Đông:</strong> Vịnh San Hô & Ngọn Hải Đăng</span></li>
                        <li><span className="harbor-book-check" aria-hidden="true">4</span><span><strong>Chợ Nổi Nam:</strong> Đua Thuyền Hoa Đăng & Câu Cá</span></li>
                        <li><span className="harbor-book-check" aria-hidden="true">5</span><span><strong>Đảo Sương Mù:</strong> Mở sau 4 Mảnh Ấn + Hải Đăng</span></li>
                      </ul>
                      <p className="harbor-book-note">
                        Bấm phím <strong>M</strong> hoặc chạm bản đồ góc trái để phóng to và ghim đường đi.
                      </p>
                    </section>
                  )}

                  <footer className="harbor-book-folio">Trang 2</footer>
                </section>
              </>
            )}

            {page === 'seals' && (
              <>
                {/* Left Page: 7 Heritage Seals */}
                <section className="harbor-book-page harbor-book-page--left" aria-label="7 Mảnh Ấn Di Sản">
                  <header className="harbor-book-page-head">
                    <span className="harbor-book-kicker">BỘ SƯU TẬP CỐT LÕI</span>
                    <h2 id="harbor-journey-title">7 Mảnh Ấn Di Sản</h2>
                    <p className="harbor-journal-counts">Đã tìm {seals}/7 mảnh ấn trên quần đảo</p>
                  </header>
                  <ul className="harbor-book-seallist">
                    {HERITAGE_SEALS.map((seal, idx) => {
                      const found = Boolean(heritageSeals[seal.id]);
                      const placed = Boolean(placedSeals[seal.id]);
                      return (
                        <li key={seal.id} className={placed ? 'is-placed' : found ? 'is-found' : ''}>
                          <span className="harbor-book-seal">{idx + 1}</span>
                          <div>
                            <strong>{seal.name || `Mảnh Ấn ${idx + 1}`}</strong>
                            <small>{placed ? 'Đã khai ấn tại Trống Đồng' : found ? 'Đã tìm thấy · mang về Trống Đồng' : seal.source}</small>
                          </div>
                          <em>{placed ? 'Đã đặt' : found ? 'Sẵn sàng' : 'Chưa tìm'}</em>
                        </li>
                      );
                    })}
                  </ul>
                  <footer className="harbor-book-folio">Trang 3</footer>
                </section>

                {/* Right Page: 8 Explorer Badges */}
                <section className="harbor-book-page harbor-book-page--right" aria-label="Huy hiệu Nhà Thám Hiểm">
                  <header className="harbor-book-page-head">
                    <span className="harbor-book-kicker">DẤU ẤN HÀNH TRÌNH</span>
                    <h3>Huy Hiệu ({earnedBadgeList.length}/{BADGES.length})</h3>
                  </header>
                  <div className="harbor-book-badges">
                    {BADGES.map((badge) => {
                      const earned = earnedIds.has(badge.id);
                      return (
                        <div key={badge.id} className={`harbor-book-badge${earned ? ' is-earned' : ''}`}>
                          <span className="harbor-book-stamp" aria-hidden="true">{badge.mark}</span>
                          <strong>{badge.name}</strong>
                          <small>{earned ? 'Đã đạt' : 'Chưa mở'}</small>
                        </div>
                      );
                    })}
                  </div>
                  <footer className="harbor-book-folio">Trang 4</footer>
                </section>
              </>
            )}

            {page === 'library' && (
              <>
                <section className="harbor-book-page harbor-book-page--left" aria-label="Tủ Sổ Sách Khám Phá">
                  <header className="harbor-book-page-head">
                    <span className="harbor-book-kicker">THƯ VIỆN CÁ NHÂN</span>
                    <h2 id="harbor-journey-title">Tủ Sổ Sách</h2>
                    <p className="harbor-journal-counts">Mở nhanh các sổ ghi chép và bộ sưu tập của bạn</p>
                  </header>
                  <div className="harbor-book-shortcuts">
                    {onOpenAtlas && (
                      <button type="button" className="harbor-book-shortcut" onClick={() => { onClose(); onOpenAtlas('atlas'); }}>
                        <strong>Sổ Địa Đồ 36 Vùng</strong>
                        <span>Xem các vùng văn hóa & bộ bài Bản Sắc Việt</span>
                      </button>
                    )}
                    {onOpenTreasureMap && (
                      <button type="button" className="harbor-book-shortcut" onClick={() => { onClose(); onOpenTreasureMap(); }}>
                        <strong>Bản Đồ Kho Báu Cổ ({treasures}/15)</strong>
                        <span>Ghép 3 mảnh bản đồ tìm Đại Rương Di Sản</span>
                      </button>
                    )}
                    {onOpenFishingJournal && (
                      <button type="button" className="harbor-book-shortcut" onClick={() => { onClose(); onOpenFishingJournal(); }}>
                        <strong>Sổ Tay Câu Cá ({fish}/8)</strong>
                        <span>8 loài cá Việt Nam & chai thư ký ức</span>
                      </button>
                    )}
                    {onOpenPassport && (
                      <button type="button" className="harbor-book-shortcut" onClick={() => { onClose(); onOpenPassport(); }}>
                        <strong>Hộ Chiếu Nhà Thám Hiểm</strong>
                        <span>Xuất thẻ kỷ niệm Vietverse độ phân giải cao</span>
                      </button>
                    )}
                  </div>
                  <footer className="harbor-book-folio">Trang 5</footer>
                </section>

                <section className="harbor-book-page harbor-book-page--right" aria-label="Ghi chú lữ hành">
                  <header className="harbor-book-page-head">
                    <span className="harbor-book-kicker">CẨM NANG LỮ HÀNH</span>
                    <h3>Phím tắt nhanh</h3>
                  </header>
                  <dl className="harbor-book-tips">
                    <div><dt><kbd>Tab</kbd></dt><dd>Mở / đóng Sổ Hành Trình</dd></div>
                    <div><dt><kbd>M</kbd></dt><dd>Mở Hải Đồ phóng to kiểu Google Maps</dd></div>
                    <div><dt><kbd>Esc</kbd></dt><dd>Mở trang Cài đặt hoặc đóng hộp thoại</dd></div>
                    <div><dt><kbd>N</kbd></dt><dd>Chuyển Nắng sớm · Hoàng hôn · Đêm đèn lồng</dd></div>
                    <div><dt><kbd>E</kbd></dt><dd>Trò chuyện NPC, lên thuyền, mở Bàn Triện</dd></div>
                    <div><dt><kbd>F</kbd></dt><dd>Đào kho báu, gõ Trống Đồng, câu cá</dd></div>
                  </dl>
                  <footer className="harbor-book-folio">Trang 6</footer>
                </section>
              </>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
