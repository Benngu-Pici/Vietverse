import React, { Component, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { PCFSoftShadowMap } from 'three';
import Voyage from './world/Voyage';
import { Joystick, useHelm } from './controls/input';
import './game.css';

class CanvasBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="harbor-error">Chưa mở được cảnh 3D. Hãy bật tăng tốc đồ họa rồi tải lại trang.</div>
    ) : (
      this.props.children
    );
  }
}

const MOODS = [
  { id: 'day', label: 'Nắng sớm' },
  { id: 'dusk', label: 'Hoàng hôn' },
  { id: 'night', label: 'Đêm đèn lồng' },
];

const EMOTES = [
  { id: 'wave', key: '1', label: 'Vẫy chào' },
  { id: 'pet', key: '2', label: 'Nựng Rồng' },
  { id: 'cheer', key: '3', label: 'Xoay vui' },
  { id: 'sit', key: '4', label: 'Ngồi nghỉ' },
];

function EmoteIcon({ id }) {
  if (id === 'wave') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 11V6a2 2 0 0 0-4 0v4" />
        <path d="M14 10V4a2 2 0 0 0-4 0v6" />
        <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
        <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-7.4-5L3 13a2 2 0 0 1 3.4-2L8 13" />
      </svg>
    );
  }
  if (id === 'pet') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572" />
      </svg>
    );
  }
  if (id === 'cheer') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
        <path d="M5 19l1-2" />
        <path d="M19 19l-1-2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="6" r="2.2" />
      <path d="M9 12l2.5 2.5H16a2 2 0 0 1 2 2V20" />
      <path d="M7 11v5a2 2 0 0 0 2 2h5" />
    </svg>
  );
}

function MoodIcon({ mood }) {
  if (mood === 'day') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
      </svg>
    );
  }
  if (mood === 'dusk') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v4" />
        <path d="M5.6 9.6l2.1 2.1" />
        <path d="M18.4 9.6l-2.1 2.1" />
        <path d="M3 16h18" />
        <path d="M7 16a5 5 0 0 1 10 0" />
        <path d="M6 20h12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

export default function GameRoute() {
  const [region, setRegion] = useState('Cầu tre');
  const [moodIdx, setMoodIdx] = useState(0);
  const [activeEmote, setActiveEmote] = useState(null);
  const [emoteCommand, setEmoteCommand] = useState(null);

  const triggerEmote = useCallback((type) => {
    setEmoteCommand({ type, seq: Date.now() + Math.random() });
    setActiveEmote((prev) => (type === 'sit' && prev === 'sit' ? null : type));
  }, []);

  const cycleMood = useCallback(() => {
    setMoodIdx((i) => (i + 1) % MOODS.length);
  }, []);

  const handleEmoteEnd = useCallback(() => {
    setActiveEmote(null);
  }, []);

  const callbacksRef = useRef({ onEmote: triggerEmote, onCycleMood: cycleMood });
  useEffect(() => {
    callbacksRef.current = { onEmote: triggerEmote, onCycleMood: cycleMood };
  }, [triggerEmote, cycleMood]);

  const helm = useHelm(callbacksRef);
  const currentMood = MOODS[moodIdx];

  useEffect(() => {
    const prev = document.title;
    document.title = 'Bến Vạn Sắc · Vietverse';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <main className="harbor-game" aria-label="Bến Vạn Sắc">
      <CanvasBoundary>
        <Canvas
          shadows={{ type: PCFSoftShadowMap }}
          dpr={[1, 1.75]}
          camera={{ fov: 32, near: 0.15, far: 120 }}
          gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
        >
          <Voyage
            helm={helm}
            onRegion={setRegion}
            mood={currentMood.id}
            emoteCommand={emoteCommand}
            onEmoteEnd={handleEmoteEnd}
          />
        </Canvas>
      </CanvasBoundary>

      {/* Top-Left Title & Current Zone */}
      <header className="harbor-heading">
        <img src="/assets/images/rong-lac-hong.jpg" alt="" />
        <div>
          <h1>Bến Vạn Sắc</h1>
          <span aria-live="polite">{region}</span>
        </div>
      </header>

      {/* Top-Right Time-of-Day Lantern Switcher + Home Return */}
      <div className="harbor-top-actions">
        <button
          type="button"
          className="harbor-mood-btn"
          onClick={cycleMood}
          title="Đổi thời gian (Phím N)"
          aria-label={`Đổi ánh sáng: ${currentMood.label}`}
        >
          <MoodIcon mood={currentMood.id} />
          <span>{currentMood.label}</span>
          <kbd>N</kbd>
        </button>
        <Link to="/" className="harbor-home" aria-label="Về trang chính">
          ← <span>Vietverse</span>
        </Link>
      </div>

      {/* Bottom-Left Controls / Touch Joystick */}
      <div className="harbor-controls">
        <Joystick helm={helm} />
        <p className="harbor-keys">
          <kbd>W A S D</kbd> Đi <i /> <kbd>Space</kbd> Nhảy <i /> Nhấp Rồng để nựng
        </p>
      </div>

      {/* Bottom-Right Minimalist Emote Dock */}
      <nav className="harbor-emotes" aria-label="Biểu cảm tương tác">
        {EMOTES.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`harbor-emote-btn${activeEmote === e.id ? ' is-active' : ''}`}
            onClick={() => triggerEmote(e.id)}
            title={`${e.label} (Phím ${e.key})`}
          >
            <EmoteIcon id={e.id} />
            <span className="harbor-emote-label">{e.label}</span>
            <kbd>{e.key}</kbd>
          </button>
        ))}
      </nav>
    </main>
  );
}
