import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import VV from '../utils/vvLearn';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';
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

const CAT_TAG = {
  'lich-su': 'Lịch sử',
  'van-hoa': 'Văn hóa',
  'dia-ly': 'Địa lý',
  'ngu-van': 'Ngữ văn',
};

function BookCard({ book, onOpen }) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className="book-card" onClick={() => onOpen(book)}>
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
      <div className="book-title">{book.title}</div>
    </div>
  );
}

export default function LibraryPage() {
  const location = useLocation();
  const videoRef = useRef(null);

  const [allBooks, setAllBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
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
        if (!cancelled) setError('Không thể tải dữ liệu.');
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

    if (searchTerm) {
      const qn = VV.norm(searchTerm);
      base = base.filter((b) =>
        VV.norm(
          [b.title, b.category, b.author, b.description]
            .concat(VV.toArr(b.tags), VV.toArr(b.provinces))
            .join(' ')
        ).includes(qn)
      );
    }

    return { displayedBooks: base, learnHitsCount: hitsCount };
  }, [allBooks, learnQuery, activeFilter, searchTerm]);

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

  return (
    <div className="library-page">
      <video ref={videoRef} autoPlay muted loop playsInline className="bg-video">
        <source src="/assets/video/bgvideo.mp4" type="video/mp4" />
      </video>
      <div className="video-overlay" />

      <Navbar position="fixed" activePath="/library" />

      <section className="hero-section">
        <h1 className="hero-title">
          Thư viện sách điện tử
          <br />
          Vietverse
        </h1>
        <p className="hero-desc">
          Thư viện điện tử Vietverse là kho văn hóa số, nơi lưu trữ và trình bày các giá trị truyền thống Việt Nam qua hình ảnh, video và nội dung tương tác. Không chỉ để đọc, người dùng còn có thể học và trải nghiệm văn hóa một cách sinh động, hiện đại và dễ tiếp cận.
        </p>
        <div className="search-wrap">
          <div className="search-bar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Tìm kiếm sách, chủ đề, lớp học..."
              autoComplete="off"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setSearchTerm(searchInput.trim());
              }}
            />
            <svg className="icon-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="11" rx="3" />
              <path d="M19 10a7 7 0 01-14 0" />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="8" y1="22" x2="16" y2="22" />
            </svg>
          </div>
          <button className="btn-search" type="button" onClick={() => setSearchTerm(searchInput.trim())}>
            Tìm kiếm
          </button>
        </div>
      </section>

      <section className="books-section">
        <div className="books-header">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
          </svg>
          <h2>Sách Điện Tử</h2>
        </div>

        <div className="filter-pills">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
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
                ? `🎮 Sách liên quan đến minigame vừa chơi (${learnHitsCount}):`
                : '🎮 Chưa có sách khớp — hiển thị tất cả sách:'}
            </span>
            {learnQuery.tags.map((t) => (
              <span key={t} className="lq-tag">
                #{t}
              </span>
            ))}
            {learnQuery.provinces.map((p) => (
              <span key={p} className="lq-prov">
                📍{p}
              </span>
            ))}
            <Link to="/library" className="lq-reset">
              Xem tất cả
            </Link>
          </div>
        )}

        <div className="books-grid">
          {loading ? (
            <div className="loading-books">
              <div className="spinner" />
              <span>Đang tải sách...</span>
            </div>
          ) : error ? (
            <div className="loading-books">
              <p style={{ color: 'var(--red)', fontWeight: 600 }}>{error}</p>
            </div>
          ) : displayedBooks.length === 0 ? (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.4">
                <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
              </svg>
              <p>Chưa có sách nào trong thư viện.</p>
            </div>
          ) : (
            displayedBooks.map((book) => <BookCard key={book.id} book={book} onOpen={handleOpenBook} />)
          )}
        </div>
      </section>

      {activeBook && (
        <div className="pdf-viewer">
          <div className="viewer-backdrop" onClick={() => setActiveBook(null)} />
          <div className="viewer-panel">
            <div className="viewer-header">
              <h3>{activeBook.title}</h3>
              {getBookMinigameLink(activeBook) && (
                <Link className="btn-mg" to={getBookMinigameLink(activeBook)}>
                  🎮 Minigame liên quan
                </Link>
              )}
              <button className="btn-close" type="button" onClick={() => setActiveBook(null)}>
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
