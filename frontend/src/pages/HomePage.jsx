import React, { useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';
import './HomePage.css';

const FAN_CARDS = [
  { id: 1, cls: 'card-1', src: '/assets/images/the1.png', alt: 'Thẻ 1', tip: '🎋 Trống đồng Đông Sơn - Linh hồn thời đại Hùng Vương', z: 4 },
  { id: 7, cls: 'card-7', src: '/assets/images/the7.png', alt: 'Thẻ 7', tip: '🌸 Phố cổ Hội An - Di sản thế giới', z: 4 },
  { id: 2, cls: 'card-2', src: '/assets/images/the2.png', alt: 'Thẻ 2', tip: '🌾 Áo dài & Nón lá - Thanh lịch Việt', z: 5 },
  { id: 6, cls: 'card-6', src: '/assets/images/the6.png', alt: 'Thẻ 6', tip: '⛩️ Chùa Một Cột - Biểu tượng Hà Nội', z: 5 },
  { id: 3, cls: 'card-3', src: '/assets/images/the3.png', alt: 'Thẻ 3', tip: '🏯 Văn Miếu - Quốc Tử Giám, trường đại học đầu tiên', z: 6 },
  { id: 5, cls: 'card-5', src: '/assets/images/the5.png', alt: 'Thẻ 5', tip: '💃 Múa rối nước - Nghệ thuật dân gian độc đáo', z: 6 },
  { id: 4, cls: 'card-4', src: '/assets/images/the4.png', alt: 'Thẻ 4', tip: '🍜 Phở - Tinh hoa ẩm thực trường tồn', z: 7 },
];

const CORE_TEAM = [
  { name: 'Trần Hà Linh', img: '/assets/images/dn1.png', size: 'card--sm', delay: '0.10s' },
  { name: 'Lê Thị Phương Chi', img: '/assets/images/dn2.png', size: 'card--lg', delay: '0.22s' },
  { name: 'Nguyễn Ngọc Gia Bảo', img: '/assets/images/dn3.png', size: 'card--lg', delay: '0.34s' },
  { name: 'Nguyễn Ngọc Minh Châu', img: '/assets/images/dn4.png', size: 'card--sm', delay: '0.46s', compactLabel: true },
];

const GROUP_MEMBERS = [
  { name: 'Trương Nguyên Khang', img: '/assets/images/tv1.jpg', size: 'card--sm', delay: '0.10s', imgStyle: { objectFit: 'cover', objectPosition: 'bottom' } },
  { name: 'Đoàn Ngọc Tố Như', img: '/assets/images/tv2.jpg', size: 'card--sm', delay: '0.22s' },
];

const ADVISORS = [
  { name: 'Tạ Công Tính', role: 'Giáo viên THPT FPT', img: '/assets/images/cv1.jpg', size: 'card--md-sm', delay: '0.10s' },
  { name: 'Nguyễn Thị Khánh Vân', role: 'Giảng viên Đại học FPT', img: '/assets/images/cv2.jpg', size: 'card--md', delay: '0.22s' },
  { name: 'Hoàng Đỗ Tú Quyên', role: 'Giáo viên THPT FPT', img: '/assets/images/cv3.jpg', size: 'card--md-sm', delay: '0.34s' },
];

const TAGLINE_COLORS = ['#ffd54f', '#ffc107', '#ffb74d', '#ffe082', '#ffcc80'];

export default function HomePage() {
  const [taglineIdx, setTaglineIdx] = useState(0);
  const [teamRevealed, setTeamRevealed] = useState(false);
  const [glowKey, setGlowKey] = useState(0);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [bouncedCard, setBouncedCard] = useState(null);

  const videoRef = useRef(null);
  const introRef = useRef(null);
  const teamRef = useRef(null);

  useEffect(() => {
    document.title = 'Vietverse | Văn hóa Việt thăng hoa';
    videoRef.current?.play().catch(() => {});

    const colorTimer = setInterval(() => {
      if (document.hasFocus()) {
        setTaglineIdx((prev) => (prev + 1) % TAGLINE_COLORS.length);
      }
    }, 2000);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    const introNodes = introRef.current?.querySelectorAll('.observe-intro') || [];
    introNodes.forEach((el) => observer.observe(el));

    const fallbackTimer = setTimeout(() => {
      introNodes.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight - 80) {
          el.classList.add('visible');
        }
      });
    }, 400);

    return () => {
      clearInterval(colorTimer);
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
      if (el.getBoundingClientRect().top < window.innerHeight - 80) {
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
    setBouncedCard(id);
    setTimeout(() => setBouncedCard(null), 160);
  };

  return (
    <div className="home-page">
      <video ref={videoRef} autoPlay muted loop playsInline className="bg-video">
        <source src="/assets/video/bgvideo.mp4" type="video/mp4" />
      </video>
      <div className="video-overlay" />

      <Navbar position="fixed" activePath="/" />

      <div className="hero-gradient-overlay" />
      <div className="hero">
        <img src="/assets/images/wordmark.png" className="wordmark" alt="Vietverse wordmark" />
        <div className="tagline" style={{ color: TAGLINE_COLORS[taglineIdx] }}>
          &quot;Học để hiểu - hiểu để tự hào!&quot;
        </div>
      </div>

      <div className="glow left" />
      <div className="glow right" />
      <div key={glowKey} className="glow-card-bg" />

      <div className="fan-container">
        {FAN_CARDS.map((card) => (
          <div
            key={card.id}
            className={`card ${card.cls}`}
            title={card.tip}
            style={{ zIndex: hoveredCard === card.id ? 40 : card.z }}
            onMouseEnter={() => setHoveredCard(card.id)}
            onMouseLeave={() => setHoveredCard(null)}
            onClick={(e) => handleCardClick(e, card.id)}
          >
            <img
              src={card.src}
              alt={card.alt}
              style={bouncedCard === card.id ? { transform: 'scale(1.03)' } : undefined}
            />
          </div>
        ))}
      </div>

      <section className="intro-section" ref={introRef}>
        <h1 className="section__title observe-intro">Giới Thiệu Dự Án</h1>
        <p className="section__body observe-intro">
          <strong>Vietverse</strong> là một hệ sinh thái trải nghiệm văn hóa Việt Nam kết hợp giữa trò chơi và công nghệ, nơi người dùng không chỉ &quot;học&quot; mà còn thực sự &quot;chạm&quot; vào bản sắc dân tộc. Từ bộ bài tương tác đến website minigame trải dài Bắc – Trung – Nam – Tây Nguyên, Vietverse mang đến hành trình khám phá sinh động qua hình ảnh, câu chuyện và thử thách. Đặc biệt, công nghệ AR được tích hợp trên từng lá bài giúp văn hóa không còn là những trang sách tĩnh, mà trở nên sống động với âm thanh, video và trải nghiệm trực quan. Hướng đến học sinh, sinh viên, giáo viên và cả du khách quốc tế, Vietverse mở ra một cách tiếp cận mới mẻ: học văn hóa bằng sự tò mò, ghi nhớ bằng cảm xúc và lan tỏa bằng trải nghiệm.
        </p>
        <div className="section__image-wrap observe-intro">
          <img src="/assets/images/gioithieu.png" alt="Giao diện ứng dụng Vietverse trên điện thoại" />
        </div>
        <div className="section__cta observe-intro">
          <a href="#teamSection" onClick={handleRevealTeam}>
            Tìm hiểu về đội ngũ Vietverse
          </a>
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
                    <img className="card__img" src={m.img} alt={m.name} />
                    <div className="card__label" style={m.compactLabel ? { padding: '9px 0px 11px' } : undefined}>
                      <div className="card__name">{m.name}</div>
                      <div className="card__role">&nbsp;</div>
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
                    <img className="card__img" src={m.img} alt={m.name} style={m.imgStyle} />
                    <div className="card__label">
                      <div className="card__name">{m.name}</div>
                      <div className="card__role">&nbsp;</div>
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
                    <img className="card__img" src={m.img} alt={m.name} />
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
