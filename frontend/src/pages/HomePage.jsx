import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';
import HeritageCurtain from '../components/HeritageCurtain';
import AmbientParticles from '../components/AmbientParticles';
import ScrollProgressBar from '../components/ScrollProgressBar';
import { DECK_IMAGE_DIR, DECK_THUMB_DIR } from '../game/content/sealCards.js';
import './HomePage.css';

// Visual order left-to-right (order: 0..6) — dải màu đối xứng (Xanh lá → Xanh dương → Vàng → Đỏ tâm → Vàng → Xanh dương → Xanh lá)
// Ảnh lá lấy qua hằng thư mục từ sealCards.js (module nhẹ, không import dữ liệu bộ 58 lá vào chunk trang chủ).
const FAN_CARDS = [
  { id: 1, order: 0, deckId: 'xanhla-1', code: 'Lá bài I', cls: 'card-1', title: 'Lễ hội voi', sub: 'Nét văn hóa đặc sắc đại ngàn Tây Nguyên', z: 4 },
  { id: 7, order: 6, deckId: 'xanhla-9', code: 'Lá bài VII', cls: 'card-7', title: 'Múa xòe Thái', sub: 'Di sản văn hóa phi vật thể Tây Bắc', z: 4 },
  { id: 2, order: 1, deckId: 'xanhduong-6', code: 'Lá bài II', cls: 'card-2', title: 'Áo Nhật Bình', sub: 'Cổ phục cung đình triều Nguyễn', z: 5 },
  { id: 6, order: 5, deckId: 'xanhduong-7', code: 'Lá bài VI', cls: 'card-6', title: 'Phong Nha – Kẻ Bàng', sub: 'Kỳ quan thiên nhiên thế giới', z: 5 },
  { id: 3, order: 2, deckId: 'vang-3', code: 'Lá bài III', cls: 'card-3', title: 'Chùa Một Cột', sub: 'Biểu tượng kiến trúc Thăng Long', z: 6 },
  { id: 5, order: 4, deckId: 'vang-2', code: 'Lá bài V', cls: 'card-5', title: 'Dân ca Quan họ', sub: 'Giai điệu giao duyên Kinh Bắc', z: 6 },
  { id: 4, order: 3, deckId: 'do-5', code: 'Lá bài IV', cls: 'card-4', title: 'Nghệ thuật Hát Bội', sub: 'Di sản sân khấu cổ truyền dân tộc', z: 7 },
].map((card) => ({
  ...card,
  src: `${DECK_THUMB_DIR}/${card.deckId}.webp`,
  full: `${DECK_IMAGE_DIR}/${card.deckId}.webp`,
}));

const ECOSYSTEM_MODULES = [
  {
    num: '01',
    to: '/explore',
    title: 'Bản Đồ 34 Tỉnh Thành',
    desc: 'Tra cứu địa lý hành chính hiện hành, chiều sâu lịch sử và nét văn hóa đặc trưng của từng vùng đất.',
  },
  {
    num: '02',
    to: '/library',
    title: 'Tàng Thư Điện Tử',
    desc: 'Kho sách số hóa trực quan về lịch sử, văn học, địa lý Việt Nam kết nối trực tiếp với bài học.',
  },
  {
    num: '03',
    to: '/ar',
    title: 'Di Sản Thực Tế Ảo AR',
    desc: 'Quét bộ thẻ bài vật lý hoặc đặt mô hình 3D công trình cổ ngay trong không gian thực.',
  },
  {
    num: '04',
    to: '/game3d',
    title: 'Thế Giới Mở 3D & Minigame',
    desc: 'Khám phá các vùng đảo cùng bạn bè, trò chuyện với NPC, lập đội và đấu minigame Đố Vui Thẻ Bài, Đua Thuyền, Ghép Thẻ.',
  },
];

const CORE_TEAM = [
  { name: 'Trần Hà Linh', img: '/assets/images/dn1.png', size: 'card--sm', delay: '0.06s' },
  { name: 'Lê Thị Phương Chi', img: '/assets/images/dn2.png', size: 'card--lg', delay: '0.14s' },
  { name: 'Nguyễn Ngọc Gia Bảo', img: '/assets/images/dn3.png', size: 'card--lg', delay: '0.22s' },
  { name: 'Nguyễn Ngọc Minh Châu', img: '/assets/images/dn4.png', size: 'card--sm', delay: '0.30s' },
];

const GROUP_MEMBERS = [
  { name: 'Trương Nguyên Khang', img: '/assets/images/tv1.jpg', size: 'card--sm', delay: '0.06s', imgStyle: { objectFit: 'cover', objectPosition: 'bottom' } },
  { name: 'Đoàn Ngọc Tố Như', img: '/assets/images/tv2.jpg', size: 'card--sm', delay: '0.14s' },
];

const ADVISORS = [
  { name: 'Tạ Công Tính', role: 'Giáo viên THPT FPT', img: '/assets/images/cv1.jpg', size: 'card--md-sm', delay: '0.06s' },
  { name: 'Nguyễn Thị Khánh Vân', role: 'Giảng viên Đại học FPT', img: '/assets/images/cv2.jpg', size: 'card--md', delay: '0.14s' },
  { name: 'Hoàng Đỗ Tú Quyên', role: 'Giáo viên THPT FPT', img: '/assets/images/cv3.jpg', size: 'card--md-sm', delay: '0.22s' },
];

export default function HomePage() {
  const [teamRevealed, setTeamRevealed] = useState(false);
  const [activeCardId, setActiveCardId] = useState(null);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const [mouseNorm, setMouseNorm] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [curtainReplay, setCurtainReplay] = useState(0);

  const videoRef = useRef(null);
  const introRef = useRef(null);
  const teamRef = useRef(null);

  const activeCard = FAN_CARDS.find((c) => c.id === activeCardId) || null;
  const pastHero = scrollY > 150;
  const heroProgress = Math.min(1, scrollY / 520);

  useEffect(() => {
    document.title = 'Vietverse | Văn hóa Việt thăng hoa';
    videoRef.current?.play().catch(() => {});

    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    const introNodes = introRef.current?.querySelectorAll('.observe-intro') || [];
    introNodes.forEach((el) => observer.observe(el));

    const fallbackTimer = setTimeout(() => {
      introNodes.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight - 60) {
          el.classList.add('visible');
        }
      });
    }, 350);

    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!teamRevealed) return;
    const nodes = document.querySelectorAll('.team-section .fade-in');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.1 }
    );
    nodes.forEach((el) => {
      observer.observe(el);
      if (el.getBoundingClientRect().top < window.innerHeight - 60) {
        el.classList.add('visible');
      }
    });
    return () => observer.disconnect();
  }, [teamRevealed]);

  const handleHeroMouseMove = (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setMouseNorm({ x: nx, y: ny });
  };

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilt({ rx: -py * 11, ry: px * 13 });
  };

  const getCardInnerTransform = (card) => {
    if (!activeCard) return 'translate3d(0, 0, 0) rotate(0deg) scale(1)';
    if (card.id === activeCard.id) {
      return `translate3d(0, -30px, 32px) rotateX(${cardTilt.rx.toFixed(1)}deg) rotateY(${cardTilt.ry.toFixed(1)}deg) scale(1.06)`;
    }
    // Physical fan spread: neighbors slide gently aside to make room
    const delta = card.order - activeCard.order;
    const shiftX = delta < 0 ? -28 : 28;
    const rot = delta < 0 ? -2.2 : 2.2;
    return `translate3d(${shiftX}px, 8px, 0) rotate(${rot}deg) scale(0.985)`;
  };

  const handleRevealTeam = (e) => {
    e.preventDefault();
    setTeamRevealed(true);
    setTimeout(() => {
      teamRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleCardClick = (e, id) => {
    e.stopPropagation();
    setActiveCardId((prev) => (prev === id ? null : id));
  };

  return (
    <div
      className="home-page"
      onClick={() => setActiveCardId(null)}
      onMouseMove={handleHeroMouseMove}
    >
      <HeritageCurtain forceTrigger={curtainReplay} />
      <ScrollProgressBar />

      <video ref={videoRef} autoPlay muted loop playsInline className="bg-video">
        <source src="/assets/video/bgvideo.mp4" type="video/mp4" />
      </video>
      <div className="video-overlay" />

      {/* Subtle etched rotating Dong Son bronze drum watermark */}
      <div
        className="hero-drum-watermark"
        aria-hidden="true"
        style={{
          transform: `translate3d(${(-mouseNorm.x * 16).toFixed(1)}px, ${(-mouseNorm.y * 12).toFixed(1)}px, 0)`,
        }}
      >
        <svg viewBox="0 0 300 300" fill="none" stroke="#e8d8b8">
          <circle cx="150" cy="150" r="142" strokeWidth="1" />
          <circle cx="150" cy="150" r="128" strokeWidth="0.8" strokeDasharray="5 5" />
          <circle cx="150" cy="150" r="106" strokeWidth="1" />
          <circle cx="150" cy="150" r="88" strokeWidth="0.7" strokeDasharray="2 6" />
          <circle cx="150" cy="150" r="46" strokeWidth="1.2" />
          {Array.from({ length: 14 }).map((_, i) => {
            const deg = (i * 360) / 14;
            const rad = (deg * Math.PI) / 180;
            const rL = ((deg - 8) * Math.PI) / 180;
            const rR = ((deg + 8) * Math.PI) / 180;
            return (
              <polygon
                key={i}
                strokeWidth="0.9"
                points={`${(150 + Math.cos(rL) * 48).toFixed(1)},${(150 + Math.sin(rL) * 48).toFixed(1)} ${(150 + Math.cos(rad) * 86).toFixed(1)},${(150 + Math.sin(rad) * 86).toFixed(1)} ${(150 + Math.cos(rR) * 48).toFixed(1)},${(150 + Math.sin(rR) * 48).toFixed(1)}`}
              />
            );
          })}
          <circle cx="150" cy="150" r="14" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Subtle gallery floating paper dust motes */}
      <AmbientParticles count={26} />

      <Navbar position="fixed" activePath="/" />

      <div className="hero-gradient-overlay" />
      <div className="hero">
        <div
          className="hero-content-parallax"
          style={{
            transform: `translate3d(${(mouseNorm.x * 8).toFixed(1)}px, ${(-168 - heroProgress * 90 + mouseNorm.y * 6).toFixed(1)}px, 0) scale(${(1 - heroProgress * 0.06).toFixed(3)})`,
            opacity: Math.max(0, 1 - heroProgress * 1.15),
          }}
        >
          <img src="/assets/images/wordmark.png" className="wordmark" alt="Vietverse" />
          <div className="tagline-row">
            <span className="tagline-rule" aria-hidden="true" />
            <div className="tagline">&ldquo;Học để hiểu — hiểu để tự hào&rdquo;</div>
            <span className="tagline-rule" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Exhibition Placard */}
      <div className={`card-placard ${activeCard && !pastHero ? 'show' : ''}`} aria-live="polite">
        <div className="card-placard-index">{activeCard?.code || ''}</div>
        <div className="card-placard-title">{activeCard?.title || ''}</div>
        <div className="card-placard-sub">{activeCard?.sub || ''}</div>
      </div>

      {/* Scroll Cue */}
      <button
        type="button"
        className={`scroll-cue ${pastHero ? 'hidden' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          introRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      >
        <span>Giới thiệu</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* 7-Card Fan with Physical Spread + 3D Tilt + Silk Sheen */}
      <div
        className={`fan-container ${activeCardId ? 'has-hover' : ''}`}
        style={{
          transform: `translate3d(${(mouseNorm.x * 11).toFixed(1)}px, ${(heroProgress * 70).toFixed(1)}px, 0)`,
          opacity: Math.max(0.15, 1 - heroProgress * 0.9),
        }}
      >
        {FAN_CARDS.map((card) => {
          const isActive = activeCardId === card.id;
          return (
            <div
              key={card.id}
              className={`card ${card.cls} ${isActive ? 'is-active' : ''}`}
              style={{ zIndex: isActive ? 40 : card.z }}
              role="button"
              tabIndex={0}
              aria-label={`${card.title} — ${card.sub}`}
              onMouseEnter={() => {
                setActiveCardId(card.id);
                setCardTilt({ rx: 0, ry: 0 });
              }}
              onMouseMove={handleCardMouseMove}
              onMouseLeave={() => {
                setActiveCardId(null);
                setCardTilt({ rx: 0, ry: 0 });
              }}
              onFocus={() => setActiveCardId(card.id)}
              onBlur={() => setActiveCardId(null)}
              onClick={(e) => handleCardClick(e, card.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCardClick(e, card.id);
                }
              }}
            >
              <div className="card-inner" style={{ transform: getCardInnerTransform(card) }}>
                <img
                  src={card.src}
                  srcSet={card.src === card.full ? undefined : `${card.src} 400w, ${card.full} 900w`}
                  sizes="(max-width: 760px) 150px, 260px"
                  alt={card.title}
                  loading="lazy"
                  decoding="async"
                />
                <div className="card-sheen" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      <section className="intro-section" ref={introRef}>
        <div className="intro-inner">
          <div className="editorial-header">
            <div className="section__eyebrow">Không gian di sản số Việt Nam</div>
            <h1 className="section__title observe-intro">Giới Thiệu Dự Án</h1>
            <div className="heritage-divider" aria-hidden="true">◆</div>
          </div>

          <p className="section__body observe-intro">
            <strong>Vietverse</strong> là một hệ sinh thái trải nghiệm văn hóa Việt Nam kết hợp giữa trò chơi và công nghệ, nơi người dùng không chỉ &ldquo;học&rdquo; mà còn thực sự &ldquo;chạm&rdquo; vào bản sắc dân tộc. Từ bộ bài tương tác đến website minigame trải dài Bắc – Trung – Nam – Tây Nguyên, Vietverse mang đến hành trình khám phá sinh động qua hình ảnh, câu chuyện và thử thách. Đặc biệt, công nghệ AR được tích hợp trên từng lá bài giúp văn hóa không còn là những trang sách tĩnh, mà trở nên sống động với âm thanh, video và trải nghiệm trực quan. Hướng đến học sinh, sinh viên, giáo viên và cả du khách quốc tế, Vietverse mở ra một cách tiếp cận mới mẻ: học văn hóa bằng sự tò mò, ghi nhớ bằng cảm xúc và lan tỏa bằng trải nghiệm.
          </p>

          <div className="ecosystem-grid observe-intro">
            {ECOSYSTEM_MODULES.map((m, idx) => (
              <Link
                key={m.to}
                to={m.to}
                className="eco-card"
                style={{ transitionDelay: `${idx * 85}ms` }}
              >
                <div className="eco-num">{m.num}</div>
                <div className="eco-title">{m.title}</div>
                <div className="eco-desc">{m.desc}</div>
                <div className="eco-link-hint">
                  Khám phá <span aria-hidden="true">→</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="section__image-wrap observe-intro">
            <img src="/assets/images/gioithieu.png" alt="Giao diện ứng dụng Vietverse trên điện thoại" loading="lazy" />
          </div>

          <div className="section__cta observe-intro">
            <button
              type="button"
              className="replay-curtain-btn"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setCurtainReplay((n) => n + 1);
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
              Xem lại màn khai mạc
            </button>
            <a href="#teamSection" onClick={handleRevealTeam}>
              <span>Tìm hiểu về đội ngũ Vietverse</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      {teamRevealed && (
        <>
          <section className="team-section team-section--team" id="teamSection" ref={teamRef}>
            <div className="section__inner">
              <h2 className="section-title fade-in">Đội Ngũ VietVerse</h2>
              <div className="card-row">
                {CORE_TEAM.map((m) => (
                  <div key={m.name} className={`team-card ${m.size} fade-in`} style={{ transitionDelay: m.delay }}>
                    <img className="card__img" src={m.img} alt={m.name} loading="lazy" />
                    <div className="card__label">
                      <div className="card__name">{m.name}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="team-section team-section--members">
            <div className="section__inner">
              <h2 className="section-title fade-in">Thành Viên Nhóm</h2>
              <div className="card-row">
                {GROUP_MEMBERS.map((m) => (
                  <div key={m.name} className={`team-card ${m.size} fade-in`} style={{ transitionDelay: m.delay }}>
                    <img className="card__img" src={m.img} alt={m.name} style={m.imgStyle} loading="lazy" />
                    <div className="card__label">
                      <div className="card__name">{m.name}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="team-section team-section--advisor">
            <div className="section__inner">
              <h2 className="section-title fade-in">Ban Cố Vấn Dự Án</h2>
              <div className="card-row">
                {ADVISORS.map((m) => (
                  <div key={m.name} className={`team-card ${m.size} fade-in`} style={{ transitionDelay: m.delay }}>
                    <img className="card__img" src={m.img} alt={m.name} loading="lazy" />
                    <div className="card__label">
                      <div className="card__name">{m.name}</div>
                      <div className="card__role">{m.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      <ChatWidget />
    </div>
  );
}
