import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Vietverse | Không tìm thấy trang';
  }, []);

  return (
    <div
      className="vv-paper-bg"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--vv-font-sans)',
      }}
    >
      <Navbar position="relative" />
      <div
        style={{
          background: 'var(--vv-paper-light)',
          border: '1px solid var(--vv-border-strong)',
          borderTop: '3px solid var(--vv-lacquer)',
          maxWidth: 420,
          margin: '84px auto',
          padding: '34px 28px',
          borderRadius: 8,
          textAlign: 'center',
        }}
      >
        <div style={{ fontFamily: 'var(--vv-font-serif)', color: 'var(--vv-lacquer)', fontWeight: 700, fontSize: 44, marginBottom: 6 }}>
          404
        </div>
        <h1 style={{ fontFamily: 'var(--vv-font-serif)', fontSize: 22, fontWeight: 700, color: 'var(--vv-ink)', marginBottom: 10 }}>
          Không tìm thấy trang
        </h1>
        <p style={{ fontSize: 14, color: 'var(--vv-ink-secondary)', lineHeight: 1.65, marginBottom: 24 }}>
          Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển.
        </p>
        <Link
          to="/"
          style={{
            display: 'inline-block',
            background: 'var(--vv-lacquer)',
            color: '#faf7f0',
            padding: '10px 24px',
            borderRadius: 6,
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Về Trang chủ
        </Link>
      </div>
    </div>
  );
}
