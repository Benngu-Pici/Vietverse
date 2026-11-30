import React, { useEffect, useRef, useState } from 'react';
import { AI_CHAT_ENDPOINT } from '../config/firebase';
import './ChatWidget.css';

const SUGGESTIONS = [
  { emoji: '🏛️', label: 'Lịch sử Huế' },
  { emoji: '🎎', label: 'Văn hóa Tây Nguyên' },
  { emoji: '🗺️', label: 'Địa lý miền Bắc' },
  { emoji: '🍜', label: 'Ẩm thực 3 miền' },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMessage(content) {
  let formatted = escapeHtml(content);
  formatted = formatted.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, _lang, code) => {
    return `<pre><code>${code.trim()}</code></pre>`;
  });
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  formatted = formatted.replace(/\n/g, '<br>');
  return formatted;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [hasNotif, setHasNotif] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      html: '🇻🇳 Xin chào! Tôi là <strong>Vietverse AI</strong> — trợ lý thông minh giúp bạn khám phá lịch sử, văn hóa và địa lý Việt Nam.<br><br>Bạn muốn tìm hiểu điều gì hôm nay?',
      isWelcome: true,
    },
  ]);

  const historyRef = useRef([]);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const togglePanel = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setHasNotif(false);
        setTimeout(() => textareaRef.current?.focus(), 120);
      }
      return next;
    });
  };

  const sendText = async (rawText) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    setShowSuggestions(false);
    setMessages((prev) => [...prev, { role: 'user', html: formatMessage(text) }]);
    historyRef.current = [...historyRef.current, { role: 'user', content: text }].slice(-20);

    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsSending(true);

    try {
      const res = await fetch(AI_CHAT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({
          messages: historyRef.current.slice(-10),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || `Lỗi HTTP ${res.status}`);
      }

      if (data?.reply) {
        setMessages((prev) => [...prev, { role: 'bot', html: formatMessage(data.reply) }]);
        historyRef.current = [...historyRef.current, { role: 'assistant', content: data.reply }].slice(-20);
      } else {
        throw new Error('Phản hồi không đúng định dạng.');
      }
    } catch (err) {
      let msg = err.message || 'Có lỗi xảy ra.';
      if (msg.includes('Failed to fetch') || msg.includes('Network')) {
        msg = '❌ Không thể kết nối tới backend. Kiểm tra server đã chạy chưa.';
      }
      setMessages((prev) => [...prev, { role: 'bot', html: formatMessage(msg) }]);
    } finally {
      setIsSending(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendText(input);
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
  };

  const handleClearChat = () => {
    historyRef.current = [];
    setShowSuggestions(true);
    setMessages([
      {
        role: 'bot',
        html: '🇻🇳 Đã làm mới cuộc trò chuyện! Tôi là <strong>Vietverse AI</strong> — bạn muốn khám phá điều gì về lịch sử, văn hóa hay địa lý Việt Nam?',
        isWelcome: true,
      },
    ]);
  };

  return (
    <>
      <button id="vv-bubble" onClick={togglePanel} title="Mở Vietverse AI" aria-label="Mở trợ lý Vietverse AI" type="button">
        <img src="/assets/images/logo.png" alt="Vietverse AI" />
        {hasNotif && <span className="notif-dot" />}
      </button>

      <div id="vv-panel" className={open ? 'open' : ''} role="dialog" aria-label="Trợ lý Vietverse AI">
        <div className="vv-header">
          <img className="vv-header-logo" src="/assets/images/logo.png" alt="Vietverse AI" />
          <div className="vv-header-info">
            <div className="vv-header-name">Vietverse AI</div>
            <div className="vv-header-sub">
              <span className="vv-online-dot" />
              Trợ lý văn hóa &amp; lịch sử Việt
            </div>
          </div>
          <div className="vv-header-actions">
            <button className="vv-icon-btn" onClick={handleClearChat} title="Làm mới đoạn chat" aria-label="Làm mới đoạn chat" type="button">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.1">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
            </button>
            <button className="vv-icon-btn" onClick={togglePanel} title="Thu nhỏ" aria-label="Thu nhỏ khung chat" type="button">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
          </div>
        </div>

        <div className="vv-messages">
          {messages.map((m, i) => (
            <div className={`vv-msg ${m.role}`} key={i}>
              {m.role === 'bot' && (
                <img className="vv-msg-avatar" src="/assets/images/logo.png" alt="bot" />
              )}
              <div>
                <div className="vv-bubble-text" dangerouslySetInnerHTML={{ __html: m.html }} />
                {m.isWelcome && showSuggestions && (
                  <div className="vv-suggestions">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s.label}
                        className="vv-suggestion-chip"
                        type="button"
                        onClick={() => sendText(s.label)}
                      >
                        {s.emoji} {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="vv-msg bot">
              <img className="vv-msg-avatar" src="/assets/images/logo.png" alt="bot" />
              <div className="vv-typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="vv-input-area">
          <textarea
            ref={textareaRef}
            className="vv-input"
            placeholder="Hỏi về Việt Nam..."
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
          />
          <button
            className="vv-send-btn"
            onClick={() => sendText(input)}
            disabled={isSending}
            title="Gửi"
            type="button"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <div className="vv-footer">Vietverse AI · Khám phá Việt Nam</div>
      </div>
    </>
  );
}
