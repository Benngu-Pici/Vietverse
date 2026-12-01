import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { PCFSoftShadowMap } from 'three';
import Voyage from './world/Voyage';
import { Joystick, useHelm } from './controls/input';
import { useHarborSound } from './audio/useHarborSound';
import { CHAPTERS, CHAPTER_BY_ID } from './content/chapters';
import { getDefaultNpcs, subscribeHarborNpcs } from './content/npcRegistry';
import { useHarborProgress } from './progress/useHarborProgress';
import ChallengeModal from './ui/ChallengeModal';
import StampRitualModal from './ui/StampRitualModal';
import AtlasDeckModal from './ui/AtlasDeckModal';
import DebugOverlay, { parseDebugQuery } from './ui/DebugOverlay';
import MinimapHud from './ui/MinimapHud';
import { SKIFF_START_V2, SPAWN_V2 } from './world/terrain';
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
  const [region, setRegion] = useState('Làng Bến');
  const [moodIdx, setMoodIdx] = useState(0);
  const [activeEmote, setActiveEmote] = useState(null);
  const [emoteCommand, setEmoteCommand] = useState(null);
  const [skiffAction, setSkiffAction] = useState('');
  const [nearAction, setNearAction] = useState(null);
  const [dpr, setDpr] = useState([1, 1.75]);
  const [rubbing, setRubbing] = useState(null);

  // Stage 4 Gameplay Modals
  const [activeChapterId, setActiveChapterId] = useState(null);
  const [pressChapterId, setPressChapterId] = useState(null);
  const [atlasTab, setAtlasTab] = useState(null); // null | 'deck' | 'atlas'
  const [celebrateSeq, setCelebrateSeq] = useState(0);

  // V2 Debug Telemetry & Fast Teleport (?debug & ?debug&tp=<region>)
  const location = useLocation();
  const debugQuery = useMemo(() => parseDebugQuery(location.search), [location.search]);
  const debugEnabled = debugQuery.debug;
  const [npcs, setNpcs] = useState(() => getDefaultNpcs({ includeDebug: debugEnabled }));
  const [debugStats, setDebugStats] = useState(null);
  const mapStateRef = useRef({
    x: SPAWN_V2.x,
    z: SPAWN_V2.z,
    facing: SPAWN_V2.facing,
    boatX: SKIFF_START_V2.x,
    boatZ: SKIFF_START_V2.z,
    aboard: false,
  });

  useEffect(() => {
    return subscribeHarborNpcs(setNpcs, { includeDebug: debugEnabled });
  }, [debugEnabled]);
  const [activeTp, setActiveTp] = useState(() => debugQuery.tp);
  const [teleportCommand, setTeleportCommand] = useState(() =>
    debugQuery.tp ? { id: debugQuery.tp, seq: 1 } : null
  );
  const lastUrlTpRef = useRef(debugQuery.tp);

  useEffect(() => {
    if (!debugEnabled) {
      setDebugStats(null);
      setActiveTp(null);
      lastUrlTpRef.current = null;
      return;
    }
    if (debugQuery.tp && debugQuery.tp !== lastUrlTpRef.current) {
      lastUrlTpRef.current = debugQuery.tp;
      setActiveTp(debugQuery.tp);
      setTeleportCommand({ id: debugQuery.tp, seq: Date.now() + Math.random() });
    }
  }, [debugEnabled, debugQuery.tp]);

  const handleTeleport = useCallback((id) => {
    lastUrlTpRef.current = id;
    setActiveTp(id);
    setTeleportCommand({ id, seq: Date.now() + Math.random() });
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('debug')) url.searchParams.set('debug', '');
      url.searchParams.set('tp', id);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history errors in restricted browser contexts
    }
  }, []);

  const currentMood = MOODS[moodIdx];
  const { enabled, toggle, play } = useHarborSound(currentMood.id);
  const {
    progress,
    userInfo,
    notice,
    printedCount,
    rubbingCount,
    readyToPrintIds,
    recordRubbing,
    recordSolved,
    recordPrinted,
    spendHint,
    pushNotice,
  } = useHarborProgress();

  const activeNpc = useMemo(
    () => (activeChapterId ? npcs.find((n) => n.id === activeChapterId) || null : null),
    [npcs, activeChapterId]
  );
  const activeChapter = activeChapterId
    ? CHAPTER_BY_ID[activeNpc?.chapterId || activeChapterId] || null
    : null;
  const activeProgressKey = activeChapter?.id || activeNpc?.id || activeChapterId;
  const modalOpen = Boolean(activeChapter || activeNpc || pressChapterId || atlasTab);

  const onReveal = useCallback(
    (id, text) => {
      if (text) {
        play('ink');
        recordRubbing(id);
      }
      setRubbing((current) => (text ? { id, text } : current?.id === id ? null : current));
    },
    [play, recordRubbing]
  );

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

  const openChapter = useCallback((id) => {
    setAtlasTab(null);
    setPressChapterId(null);
    setActiveChapterId(id);
  }, []);

  const openPress = useCallback(
    (explicitId) => {
      setActiveChapterId(null);
      setAtlasTab(null);
      const targetId =
        explicitId ||
        readyToPrintIds[0] ||
        CHAPTERS.find((c) => progress.printed[c.id])?.id;
      if (targetId) {
        setPressChapterId(targetId);
      } else {
        pushNotice(
          'Chưa có Bản Khắc Gỗ',
          'Hãy trò chuyện với An Nhiên, Hải An hoặc Minh Khang để hoàn thành thử thách rồi mang bản khắc về Xưởng In nhé!'
        );
      }
    },
    [readyToPrintIds, progress.printed, pushNotice]
  );

  const handleMintComplete = useCallback(
    async (chapterId) => {
      const granted = await recordPrinted(chapterId);
      setCelebrateSeq((s) => s + 1);
      return granted;
    },
    [recordPrinted]
  );

  const callbacksRef = useRef({ onEmote: triggerEmote, onCycleMood: cycleMood });
  useEffect(() => {
    callbacksRef.current = {
      onEmote: (t) => {
        if (!modalOpen) triggerEmote(t);
      },
      onCycleMood: () => {
        if (!modalOpen) cycleMood();
      },
    };
  }, [triggerEmote, cycleMood, modalOpen]);

  const helm = useHelm(callbacksRef);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Bến Vạn Sắc · Vietverse';
    return () => {
      document.title = prev;
    };
  }, []);

  // ESC closes any active Stage 4 modal cleanly
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setActiveChapterId(null);
        setPressChapterId(null);
        setAtlasTab(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const questLine =
    printedCount === CHAPTERS.length
      ? 'Bến Vạn Sắc đã khai hội! Xem lại Bộ Bài & Địa Đồ 36 vùng.'
      : readyToPrintIds.length > 0
        ? `Đã có ${readyToPrintIds.length} bản khắc — về Xưởng In Vietverse dập triện!`
        : 'Gặp An Nhiên, Hải An, Minh Khang · Bật Đêm (N) soi Dấu Mực Ẩn';

  return (
    <main className="harbor-game" aria-label="Bến Vạn Sắc">
      <CanvasBoundary>
        <Canvas
          shadows={{ type: PCFSoftShadowMap }}
          dpr={dpr}
          camera={{ fov: 32, near: 0.15, far: 120 }}
          gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
        >
          <Voyage
            helm={helm}
            onRegion={setRegion}
            mood={currentMood.id}
            emoteCommand={emoteCommand}
            onEmoteEnd={handleEmoteEnd}
            onSkiffAction={setSkiffAction}
            onDpr={setDpr}
            onReveal={onReveal}
            playSound={play}
            progress={progress}
            npcs={npcs}
            onSelectChapter={openChapter}
            onSelectNpc={openChapter}
            onOpenPress={openPress}
            onNearAction={setNearAction}
            modalOpen={modalOpen}
            celebrateSeq={celebrateSeq}
            debugEnabled={debugEnabled}
            onDebugStats={setDebugStats}
            teleportCommand={teleportCommand}
            mapStateRef={mapStateRef}
          />
        </Canvas>
      </CanvasBoundary>

      <MinimapHud
        mapStateRef={mapStateRef}
        npcs={npcs}
        progress={progress}
        mistUnlocked={debugEnabled}
      />

      {debugEnabled && (
        <DebugOverlay
          stats={debugStats}
          region={region}
          activeTp={activeTp}
          onTeleport={handleTeleport}
        />
      )}

      {/* Top-Left Brand Title, Current Zone & Compact Quest Bar */}
      <header className="harbor-heading">
        <img src="/assets/images/rong-lac-hong.jpg" alt="" />
        <div>
          <h1>Bến Vạn Sắc</h1>
          <span aria-live="polite">{region}</span>
        </div>
      </header>

      {currentMood.id !== 'night' && (
        <div className="harbor-quest-pill">
          <div className="harbor-quest-copy">
            <strong>
              VIETVERSE · {printedCount}/{CHAPTERS.length} Lá Bản Sắc · {rubbingCount}/3 Dấu Đêm
            </strong>
            <span>{questLine}</span>
          </div>
          <button
            type="button"
            className="harbor-quest-btn"
            onClick={() => setAtlasTab(readyToPrintIds.length ? 'deck' : 'deck')}
          >
            Bộ bài & Địa đồ
          </button>
        </div>
      )}

      {/* Top-Right Sound, Time-of-Day, Atlas, Character & Home Return */}
      <div className="harbor-top-actions">
        <button
          type="button"
          className="harbor-sound harbor-emote-btn"
          onClick={toggle}
          aria-label="Âm thanh bến sông"
          aria-pressed={enabled}
          title={enabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9h4l5-4v14l-5-4H3z" />
            {enabled ? <path d="M16 8q4 4 0 8m3-11q7 7 0 14" /> : <path d="m16 9 5 6m0-6-5 6" />}
          </svg>
        </button>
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
        <button
          type="button"
          className="harbor-home harbor-atlas-trigger"
          onClick={() => setAtlasTab('atlas')}
          title="Sổ Địa Đồ 36 vùng & Bộ Bài Vietverse"
        >
          Địa đồ ({printedCount}/36)
        </button>
        <Link to="/profile#nhan-vat" className="harbor-home" aria-label="Tùy chỉnh nhân vật trong Hồ sơ">
          Nhân vật
        </Link>
        <Link to="/" className="harbor-home" aria-label="Về trang chính">
          ← <span>Vietverse</span>
        </Link>
      </div>

      {/* Night Memory Ink Toast (kept exact class/structure for Stage 3 playtest compatibility) */}
      {currentMood.id === 'night' && (
        <aside className="harbor-ink" aria-live="polite">
          <strong>{rubbing ? 'Dấu Mực Ẩn' : 'Đèn Lồng Ký Ức'}</strong>
          {rubbing?.text || 'Đưa đèn lại gần bàn ngói, hải đồ hoặc bưu ảnh.'}
        </aside>
      )}

      {/* Non-blocking Progression Toast */}
      {notice && (
        <aside className="harbor-toast" role="status">
          <strong>{notice.title}</strong>
          <span>{notice.body}</span>
        </aside>
      )}

      {/* Contextual Interact Action (NPC or Printing Press) */}
      {nearAction && !skiffAction && !modalOpen && (
        <div className="harbor-interact">
          <button
            type="button"
            className="harbor-emote-btn is-active"
            onClick={() => (nearAction.kind === 'press' ? openPress() : openChapter(nearAction.id))}
          >
            <span>{nearAction.label}</span> <kbd>E</kbd>
          </button>
        </div>
      )}

      {/* Boat Boarding / Landing Action */}
      {skiffAction && (
        <div className="harbor-skiff">
          {skiffAction === 'rowing' ? (
            <span>Chèo sát bờ để lên bến</span>
          ) : (
            <button
              type="button"
              className="harbor-emote-btn"
              onClick={() => {
                helm.current.useQueued = true;
              }}
            >
              {skiffAction === 'board' ? 'Lên thuyền' : 'Lên bờ'} <kbd>E</kbd>
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left Controls / Touch Joystick */}
      <div className="harbor-controls">
        <Joystick helm={helm} />
        <p className="harbor-keys">
          <kbd>W A S D</kbd> Đi <i /> <kbd>E</kbd> Tương tác <i /> <kbd>Space</kbd> Nhảy <i /> Nhấp NPC / Rồng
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

      {/* Stage 4 & Registry NPC Interactive Modals */}
      {(activeChapter || activeNpc) && (
        <ChallengeModal
          key={activeProgressKey}
          chapter={activeChapter}
          npc={activeNpc}
          hasRubbing={Boolean(progress.rubbings[activeProgressKey])}
          alreadySolved={Boolean(progress.solved[activeProgressKey])}
          alreadyPrinted={Boolean(progress.printed[activeProgressKey])}
          hints={progress.hints}
          onUseHint={spendHint}
          onSwitchNight={() => setMoodIdx(2)}
          onComplete={recordSolved}
          onOpenPress={openPress}
          onClose={() => setActiveChapterId(null)}
          playSound={play}
        />
      )}

      {pressChapterId && (
        <StampRitualModal
          chapter={CHAPTER_BY_ID[pressChapterId]}
          alreadyPrinted={Boolean(progress.printed[pressChapterId])}
          playerName={userInfo.name}
          onMintComplete={handleMintComplete}
          onClose={() => setPressChapterId(null)}
          playSound={play}
        />
      )}

      {atlasTab && (
        <AtlasDeckModal
          initialTab={atlasTab}
          progress={progress}
          userInfo={userInfo}
          onSelectChapter={openChapter}
          onOpenPress={openPress}
          onClose={() => setAtlasTab(null)}
        />
      )}
    </main>
  );
}
