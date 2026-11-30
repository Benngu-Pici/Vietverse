import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import VV from '../utils/vvLearn';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';
import ScrollProgressBar from '../components/ScrollProgressBar';
import './LibraryPage.css';

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ngu-van', label: 'Ngữ Văn' },
  { id: 'lich-su', label: 'Lịch Sử' },
  { id: 'dia-ly', label: 'Địa Lý' },
  { id: 'gdcd', label: 'GDCD' },
  { id: 'van-hoa', label: 'Văn Hóa' },
  { id: 'other', label: 'Khác' },
];

const FILTER_LABELS = Object.fromEntries(FILTERS.map((f) => [f.id, f.label]));

const CAT_TAG = {
  'lich-su': 'Lịch sử',
  'van-hoa': 'Văn hóa',
  'dia-ly': 'Địa lý',
  'ngu-van': 'Ngữ văn',
};

function BookCard({ book, index, onOpen }) {
  const [imgErr, setImgErr] = useState(false);
  const catLabel = FILTER_LABELS[book.category] || 'Tài liệu';

  return (
    <div
      className="book-card"
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(book)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(book);
        }
      }}
    >
      <div className="book-cover-wrap">
        {book.coverUrl && !imgErr ? (
          <img src={book.coverUrl} alt={book.title} loading="lazy" onError={() => setImgErr(true)} />
        ) : (
          <div className="cover-fallback">
            <span>{book.title}</span>
          </div>
        )}
        {book.grade && <div className="grade-badge">{book.grade}</div>}
      </div>
      <div className="book-meta-row">
        <span className="book-cat-chip">{catLabel}</span>
      </div>
      <div className="book-title">{book.title}</div>
    </div>
  );
}

export default function LibraryPage() {
  const location = useLocation();
  const videoRef = useRef(null);
  const booksSectionRef = useRef(null);

  const [allBooks, setAllBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeBook, setActiveBook] = useState(null);

  const learnQuery = useMemo(() => VV.readQuery(location.search), [location.search]);

  useEffect(() => {
    document.title = 'Vietverse | Thư Viện Sách Điện Tử';
    videoRef.current?.play().catch(() => {});

    let cancelled = false;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'books'), orderBy('createdAt', 'desc')));
        if (cancelled) return;
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAllBooks(list);

        const bid = new URLSearchParams(location.search).get('book');
        if (bid) {
          const bk = list.find((x) => x.id === bid);
          if (bk && bk.pdfUrl) setActiveBook(bk);
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setError('Không thể tải dữ liệu thư viện.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveBook(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [location.search]);

  useEffect(() => {
    document.body.style.overflow = activeBook ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeBook]);

  const { displayedBooks, learnHitsCount } = useMemo(() => {
    let base = allBooks;
    let hitsCount = 0;

    if (learnQuery.tags.length || learnQuery.provinces.length) {
      const hits = allBooks
        .map((b) => ({
          b,
          s: VV.matchScore(
            {
              tags: b.tags,
              provinces: b.provinces,
              text: [b.title, b.description, b.category, b.author].join(' '),
            },
            learnQuery
          ),
        }))
        .filter((x) => x.s > 0)
        .sort((x, y) => y.s - x.s)
        .map((x) => x.b);
      hitsCount = hits.length;
      if (hits.length) base = hits;
    }

    if (activeFilter !== 'all') {
      base = base.filter((b) => (b.category || 'other') === activeFilter);
    }

    const qTrim = searchInput.trim();
    if (qTrim) {
      const qn = VV.norm(qTrim);
      base = base.filter((b) =>
        VV.norm(
          [b.title, b.category, b.author, b.description]
            .concat(VV.toArr(b.tags), VV.toArr(b.provinces))
            .join(' ')
        ).includes(qn)
      );
    }

    return { displayedBooks: base, learnHitsCount: hitsCount };
  }, [allBooks, learnQuery, activeFilter, searchInput]);

  const handleOpenBook = (book) => {
    if (!book.pdfUrl) {
      alert('Sách này chưa có link PDF.');
      return;
    }
    setActiveBook(book);
  };

  const getViewerUrl = (pdfUrl) => {
    const m = pdfUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    return m ? `https://drive.google.com/file/d/${m[1]}/preview` : pdfUrl;
  };

  const getBookMinigameLink = (book) => {
    let mgTags = VV.toArr(book.tags).concat(VV.toArr(book.provinces));
    if (!mgTags.length && CAT_TAG[book.category]) mgTags = [CAT_TAG[book.category]];
    return mgTags.length ? '/minigame?tags=' + encodeURIComponent(mgTags.join(',')) : null;
  };

  const hasLearnQuery = learnQuery.tags.length > 0 || learnQuery.provinces.length > 0;
  const hasActiveSearchOrFilter = activeFilter !== 'all' || searchInput.trim().length > 0;

  return (
    <div className="library-page">
      <video ref={videoRef} autoPlay muted loop playsInline className="bg-video">
        <source src="/assets/video/bgvideo.mp4" type="video/mp4" />
      </video>
      <div className="video-overlay" />

      <Navbar position="fixed" activePath="/library" />
      <ScrollProgressBar />

      <section className="hero-section">
        <div className="hero-eyebrow">Kho tri thức số văn hóa Việt</div>
        <h1 className="hero-title">Thư viện sách điện tử Vietverse</h1>
        <p className="hero-desc">
          Lưu trữ và trình bày các giá trị truyền thống Việt Nam qua sách điện tử, hình ảnh và nội dung tương tác — kết nối trực tiếp với bản đồ khám phá và minigame học tập.
        </p>
        <div className="search-wrap">
          <div className="search-bar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Tìm nhanh theo tên sách, chủ đề, lớp học..."
              aria-label="Tìm kiếm sách điện tử"
              autoComplete="off"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  booksSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
            />
            {searchInput && (
              <button
                type="button"
                className="search-clear-btn"
                aria-label="Xóa từ khóa"
                onClick={() => setSearchInput('')}
              >
                ✕
              </button>
            )}
          </div>
          <button
            className="btn-search"
            type="button"
            onClick={() => booksSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Tìm kiếm
          </button>
        </div>
      </section>

      <section className="books-section" ref={booksSectionRef}>
        <div className="books-inner">
          <div className="books-header">
            <div className="books-header-left">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--vv-red)" strokeWidth="2.4" aria-hidden="true">
                <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
              </svg>
              <h2>Sách Điện Tử</h2>
            </div>
            {!loading && !error && (
              <span className="books-count-badge">
                Hiển thị {displayedBooks.length} / {allBooks.length} tài liệu
              </span>
            )}
          </div>

          <div className="filter-pills" role="tablist" aria-label="Lọc theo danh mục">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === f.id}
                className={`pill ${activeFilter === f.id ? 'active' : ''}`}
                onClick={() => setActiveFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {hasLearnQuery && (
            <div className="learn-query-bar">
              <span>
                {learnHitsCount > 0
                  ? `Sách liên quan đến bài học (${learnHitsCount}):`
                  : 'Chưa có sách khớp trực tiếp — hiển thị tất cả sách:'}
              </span>
              {learnQuery.tags.map((t) => (
                <span key={t} className="lq-tag">
                  #{t}
                </span>
              ))}
              {learnQuery.provinces.map((p) => (
                <span key={p} className="lq-prov">
                  {p}
                </span>
              ))}
              <Link to="/library" className="lq-reset">
                Xem tất cả
              </Link>
            </div>
          )}

          <div className="books-grid" aria-busy={loading}>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div className="book-skel-card" key={i}>
                  <div className="vv-skeleton book-skel-cover" />
                  <div className="vv-skeleton book-skel-line" style={{ width: '48%' }} />
                  <div className="vv-skeleton book-skel-line" style={{ width: '82%' }} />
                </div>
              ))
            ) : error ? (
              <div className="empty-state">
                <p style={{ color: 'var(--vv-red)', fontWeight: 700 }}>{error}</p>
              </div>
            ) : displayedBooks.length === 0 ? (
              <div className="empty-state">
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#c7b2b5" strokeWidth="1.4" aria-hidden="true">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                </svg>
                <p>
                  {hasActiveSearchOrFilter
                    ? 'Không tìm thấy cuốn sách nào phù hợp với từ khóa hoặc bộ lọc hiện tại.'
                    : 'Chưa có sách nào trong thư viện.'}
                </p>
                {hasActiveSearchOrFilter && (
                  <button
                    type="button"
                    className="empty-reset-btn"
                    onClick={() => {
                      setActiveFilter('all');
                      setSearchInput('');
                    }}
                  >
                    Xem tất cả sách
                  </button>
                )}
              </div>
            ) : (
              displayedBooks.map((book, idx) => (
                <BookCard key={`${activeFilter}-${book.id}`} book={book} index={idx} onOpen={handleOpenBook} />
              ))
            )}
          </div>
        </div>
      </section>

      {activeBook && (
        <div className="pdf-viewer" role="dialog" aria-modal="true" aria-label={activeBook.title}>
          <div className="viewer-backdrop" onClick={() => setActiveBook(null)} />
          <div className="viewer-panel">
            <div className="viewer-header">
              <h3>{activeBook.title}</h3>
              {getBookMinigameLink(activeBook) && (
                <Link className="btn-mg" to={getBookMinigameLink(activeBook)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <rect x="2" y="6" width="20" height="12" rx="4" />
                    <line x1="6" y1="12" x2="10" y2="12" />
                    <line x1="8" y1="10" x2="8" y2="14" />
                  </svg>
                  Minigame liên quan
                </Link>
              )}
              <button className="btn-close" type="button" aria-label="Đóng trình đọc sách" onClick={() => setActiveBook(null)}>
                ✕
              </button>
            </div>
            <iframe
              className="pdf-iframe"
              title={activeBook.title}
              src={getViewerUrl(activeBook.pdfUrl)}
              allow="autoplay"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <ChatWidget />
    </div>
  );
}
