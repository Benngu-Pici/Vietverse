import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';
import './HomePage.css';

const FAN_CARDS = [
  { id: 1, cls: 'card-1', src: '/assets/images/the1.png', alt: 'Thẻ 1', tip: 'Trống đồng Đông Sơn — Linh hồn thời đại Hùng Vương', z: 4 },
  { id: 7, cls: 'card-7', src: '/assets/images/the7.png', alt: 'Thẻ 7', tip: 'Phố cổ Hội An — Di sản văn hóa thế giới', z: 4 },
  { id: 2, cls: 'card-2', src: '/assets/images/the2.png', alt: 'Thẻ 2', tip: 'Áo dài & Nón lá — Vẻ đẹp thanh lịch Việt Nam', z: 5 },
  { id: 6, cls: 'card-6', src: '/assets/images/the6.png', alt: 'Thẻ 6', tip: 'Chùa Một Cột — Biểu tượng kiến trúc Thăng Long', z: 5 },
  { id: 3, cls: 'card-3', src: '/assets/images/the3.png', alt: 'Thẻ 3', tip: 'Văn Miếu Quốc Tử Giám — Trường đại học đầu tiên', z: 6 },
  { id: 5, cls: 'card-5', src: '/assets/images/the5.png', alt: 'Thẻ 5', tip: 'Múa rối nước — Nghệ thuật dân gian độc đáo', z: 6 },
  { id: 4, cls: 'card-4', src: '/assets/images/the4.png', alt: 'Thẻ 4', tip: 'Hát Bội & Tinh hoa di sản — Bản sắc dân tộc Việt', z: 7 },
];

const ECOSYSTEM_MODULES = [
  {
    to: '/explore',
    title: 'Khám Phá 34 Tỉnh',
    desc: 'Bản đồ Việt Nam tương tác đa tầng về lịch sử, văn hóa & địa lý.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
        <line x1="8" y1="2" x2="8" y2="18" />
        <line x1="16" y1="6" x2="16" y2="22" />
      </svg>
    ),
  },
  {
    to: '/library',
    title: 'Thư Viện Số',
    desc: 'Kho sách điện tử tích hợp tra cứu thông minh & liên kết bài học.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
      </svg>
    ),
  },
  {
    to: '/ar',
    title: 'Trải Nghiệm WebAR',
    desc: 'Quét thẻ bài vật lý & đặt mô hình 3D di sản trực tiếp trong không gian.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    ),
  },
  {
    to: '/minigame',
    title: 'Minigame 2D & Map',
    desc: 'Vừa chơi đa người chơi, trả lời câu hỏi NPC, vừa tự tạo bản đồ học tập.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="4" />
        <line x1="6" y1="12" x2="10" y2="12" />
        <line x1="8" y1="10" x2="8" y2="14" />
        <circle cx="15" cy="11" r="1" fill="currentColor" />
        <circle cx="17" cy="13" r="1" fill="currentColor" />
      </svg>
    ),
  },
];

const CORE_TEAM = [
  { name: 'Trần Hà Linh', img: '/assets/images/dn1.png', size: 'card--sm', delay: '0.06s' },
  { name: 'Lê Thị Phương Chi', img: '/assets/images/dn2.png', size: 'card--lg', delay: '0.14s' },
  { name: 'Nguyễn Ngọc Gia Bảo', img: '/assets/images/dn3.png', size: 'card--lg', delay: '0.22s' },
  { name: 'Nguyễn Ngọc Minh Châu', img: '/assets/images/dn4.png', size: 'card--sm', delay: '0.30s', compactLabel: true },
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
  const [glowKey, setGlowKey] = useState(0);
  const [activeCardId, setActiveCardId] = useState(null);
  const [pastHero, setPastHero] = useState(false);

  const videoRef = useRef(null);
  const introRef = useRef(null);
  const teamRef = useRef(null);

  const activeCard = FAN_CARDS.find((c) => c.id === activeCardId) || null;

  useEffect(() => {
    document.title = 'Vietverse | Văn hóa Việt thăng hoa';
    videoRef.current?.play().catch(() => {});

    const onScroll = () => setPastHero(window.scrollY > 140);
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
      { threshold: 0.15 }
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

  const handleRevealTeam = (e) => {
    e.preventDefault();
    setTeamRevealed(true);
    setTimeout(() => {
      teamRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleCardClick = (e, id) => {
    e.stopPropagation();
    setGlowKey((k) => k + 1);
    setActiveCardId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="home-page" onClick={() => setActiveCardId(null)}>
      <video ref={videoRef} autoPlay muted loop playsInline className="bg-video">
        <source src="/assets/video/bgvideo.mp4" type="video/mp4" />
      </video>
      <div className="video-overlay" />

      <Navbar position="fixed" activePath="/" />

      <div className="hero-gradient-overlay" />
      <div className="hero">
        <img src="/assets/images/wordmark.png" className="wordmark" alt="Vietverse" />
        <div className="tagline">&quot;Học để hiểu - hiểu để tự hào!&quot;</div>
      </div>

      <div className="glow left" />
      <div className="glow right" />
      <div key={glowKey} className="glow-card-bg" />

      {/* Spotlight Caption Pill */}
      <div className={`card-spotlight-pill ${activeCard && !pastHero ? 'show' : ''}`} aria-live="polite">
        <span className="card-spotlight-dot" />
        <span>{activeCard?.tip || ''}</span>
      </div>

      {/* Subtle Scroll Cue */}
      <button
        type="button"
        className={`scroll-cue ${pastHero ? 'hidden' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          introRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      >
        <span>Giới thiệu dự án</span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* 7-Card Fan */}
      <div className={`fan-container ${activeCardId ? 'has-hover' : ''}`}>
        {FAN_CARDS.map((card) => {
          const isActive = activeCardId === card.id;
          return (
            <div
              key={card.id}
              className={`card ${card.cls} ${isActive ? 'is-active' : ''}`}
              style={{ zIndex: isActive ? 40 : card.z }}
              role="button"
              tabIndex={0}
              aria-label={card.tip}
              onMouseEnter={() => setActiveCardId(card.id)}
              onMouseLeave={() => setActiveCardId(null)}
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
              <img src={card.src} alt={card.alt} />
            </div>
          );
        })}
      </div>

      <section className="intro-section" ref={introRef}>
        <div className="intro-inner">
          <div className="section__eyebrow observe-intro">Hệ sinh thái văn hóa số Việt Nam</div>
          <h1 className="section__title observe-intro">Giới Thiệu Dự Án</h1>
          <p className="section__body observe-intro">
            <strong>Vietverse</strong> là một hệ sinh thái trải nghiệm văn hóa Việt Nam kết hợp giữa trò chơi và công nghệ, nơi người dùng không chỉ &quot;học&quot; mà còn thực sự &quot;chạm&quot; vào bản sắc dân tộc. Từ bộ bài tương tác đến website minigame trải dài Bắc – Trung – Nam – Tây Nguyên, Vietverse mang đến hành trình khám phá sinh động qua hình ảnh, câu chuyện và thử thách. Đặc biệt, công nghệ AR được tích hợp trên từng lá bài giúp văn hóa không còn là những trang sách tĩnh, mà trở nên sống động với âm thanh, video và trải nghiệm trực quan. Hướng đến học sinh, sinh viên, giáo viên và cả du khách quốc tế, Vietverse mở ra một cách tiếp cận mới mẻ: học văn hóa bằng sự tò mò, ghi nhớ bằng cảm xúc và lan tỏa bằng trải nghiệm.
          </p>

          <div className="ecosystem-grid observe-intro">
            {ECOSYSTEM_MODULES.map((m) => (
              <Link key={m.to} to={m.to} className="eco-card">
                <div className="eco-icon">{m.icon}</div>
                <div className="eco-title">{m.title}</div>
                <div className="eco-desc">{m.desc}</div>
              </Link>
            ))}
          </div>

          <div className="section__image-wrap observe-intro">
            <img src="/assets/images/gioithieu.png" alt="Giao diện ứng dụng Vietverse trên điện thoại" loading="lazy" />
          </div>

          <div className="section__cta observe-intro">
            <a href="#teamSection" onClick={handleRevealTeam}>
              <span>Tìm hiểu về đội ngũ Vietverse</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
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
                    <div className="card__label" style={m.compactLabel ? { padding: '9px 6px 11px' } : undefined}>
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
