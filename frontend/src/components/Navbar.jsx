import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Navbar.css';

const NAV_ITEMS = [
  {
    to: '/profile',
    label: 'Profile',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    to: '/ar',
    label: 'AR',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    ),
  },
  {
    to: '/minigame',
    label: 'Minigame',
    dividerAfter: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
      </svg>
    ),
  },
  {
    to: '/library',
    label: 'Library',
    dividerAfter: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
      </svg>
    ),
  },
  {
    to: '/explore',
    label: 'Explore',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    to: '/',
    label: 'Home',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

export default function Navbar({ position = 'fixed', activePath }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const btnRef = useRef(null);

  const current = activePath || location.pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (
        drawerRef.current &&
        btnRef.current &&
        !drawerRef.current.contains(e.target) &&
        !btnRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isItemActive = (to) => {
    if (to === '/') return current === '/' || current === '/index.html';
    return current === to || current.startsWith(to + '/');
  };

  const handleLinkClick = (e, to) => {
    setMenuOpen(false);
    if (to === '/' && isItemActive('/')) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const posClass =
    position === 'sticky'
      ? 'vv-navbar--sticky'
      : position === 'relative'
        ? 'vv-navbar--relative'
        : '';

  return (
    <>
      <nav className={`vv-navbar ${posClass} ${scrolled ? 'scrolled' : ''}`} aria-label="Điều hướng chính">
        <button
          type="button"
          className="logo-btn"
          aria-label="Vietverse Trang chủ"
          onClick={() => navigate('/')}
        >
          <img src="/assets/images/logo.png" alt="Vietverse" className="logo" />
        </button>

        <div className="nav-links">
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={active ? 'nav-active' : ''}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.to)}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <button
          ref={btnRef}
          type="button"
          className={`hamburger ${menuOpen ? 'open' : ''}`}
          aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      <div ref={drawerRef} className={`vv-mobile-drawer ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="vv-drawer-inner">
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item.to);
            return (
              <React.Fragment key={item.to}>
                <Link
                  to={item.to}
                  className={active ? 'nav-active' : ''}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, item.to)}
                >
                  {item.icon}
                  {item.label}
                </Link>
                {item.dividerAfter && <div className="vv-drawer-divider" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </>
  );
}
