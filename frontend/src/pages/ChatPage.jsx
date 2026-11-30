import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';

export default function ChatPage() {
  useEffect(() => {
    document.title = 'Vietverse AI';
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#fff5f5', fontFamily: "'Be Vietnam Pro', sans-serif" }}>
      <Navbar position="sticky" activePath="/chat" />
      <div style={{ maxWidth: 680, margin: '64px auto', padding: '0 20px', textAlign: 'center' }}>
        <img src="/assets/images/logo.png" alt="Vietverse AI" style={{ width: 80, marginBottom: 16 }} />
        <h1 style={{ fontFamily: "'Baloo 2', cursive", color: '#d32f2f', fontSize: 32, marginBottom: 10 }}>
          Vietverse AI
        </h1>
        <p style={{ color: '#6b4242', lineHeight: 1.7, marginBottom: 24 }}>
          Trợ lý AI chuyên sâu về lịch sử, văn hóa và địa lý Việt Nam. Bấm vào biểu tượng Vietverse AI ở góc dưới bên phải để bắt đầu trò chuyện!
        </p>
        <Link
          to="/"
          style={{
            display: 'inline-block',
            background: '#d32f2f',
            color: '#fff',
            padding: '10px 24px',
            borderRadius: 999,
            textDecoration: 'none',
            fontWeight: 700,
          }}
        >
          ← Về Trang chủ
        </Link>
      </div>
      <ChatWidget />
    </div>
  );
}
