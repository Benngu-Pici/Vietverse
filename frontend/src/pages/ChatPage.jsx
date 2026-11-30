import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';

export default function ChatPage() {
  useEffect(() => {
    document.title = 'Vietverse AI';
  }, []);

  return (
    <div className="vv-paper-bg" style={{ minHeight: '100vh', fontFamily: 'var(--vv-font-sans)' }}>
      <Navbar position="sticky" activePath="/chat" />
      <div style={{ maxWidth: 640, margin: '76px auto', padding: '0 20px', textAlign: 'center' }}>
        <img src="/assets/images/logo.png" alt="Vietverse AI" style={{ width: 68, marginBottom: 16 }} />
        <h1 style={{ fontFamily: 'var(--vv-font-serif)', color: 'var(--vv-lacquer)', fontSize: 34, marginBottom: 12 }}>
          Vietverse AI
        </h1>
        <p style={{ color: 'var(--vv-ink-secondary)', lineHeight: 1.8, marginBottom: 26 }}>
          Trợ lý tra cứu lịch sử, văn hóa và địa lý Việt Nam. Bấm vào biểu tượng Vietverse ở góc dưới bên phải để bắt đầu trò chuyện.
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
          ← Về Trang chủ
        </Link>
      </div>
      <ChatWidget />
    </div>
  );
}
