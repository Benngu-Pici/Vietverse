import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Vietverse | Không tìm thấy trang';
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#ECEFF1',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Be Vietnam Pro', sans-serif",
      }}
    >
      <Navbar position="relative" />
      <div
        style={{
          background: '#fff',
          maxWidth: 420,
          margin: '80px auto',
          padding: '32px 28px',
          borderRadius: 16,
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          textAlign: 'center',
        }}
      >
        <h2 style={{ color: '#d32f2f', fontWeight: 800, fontSize: 42, marginBottom: 8 }}>404</h2>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#222', marginBottom: 12 }}>
          Không tìm thấy trang
        </h1>
        <p style={{ fontSize: 14, color: '#666', lineHeight: 1.6, marginBottom: 24 }}>
          Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển.
        </p>
        <Link
          to="/"
          style={{
            display: 'inline-block',
            background: '#d32f2f',
            color: '#fff',
            padding: '10px 26px',
            borderRadius: 999,
            textDecoration: 'none',
            fontWeight: 700,
          }}
        >
          Về Trang chủ
        </Link>
      </div>
    </div>
  );
}
