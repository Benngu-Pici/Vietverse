import React, { useState } from 'react';

function BookCornerIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
      <path d="M6.5 16.5H20" />
      <path d="M9 7h7M9 10.5h5" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8h12l1 12H5L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

function HallIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 4l9 6.5" />
      <path d="M5 10.5V19h14v-8.5" />
      <path d="M9.5 19v-5h5v5" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 4 3 7v13l6-3 6 3 6-3V4l-6 3-6-3Z" />
      <path d="M9 4v13M15 7v13" />
    </svg>
  );
}

function AtlasIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18" />
    </svg>
  );
}

function EmoteSparkIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5s1.4 2 3.5 2 3.5-2 3.5-2" />
      <path d="M9 9.5h.01M15 9.5h.01" />
    </svg>
  );
}

function JumpIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

function SprintIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 4 5 14h6l-1 6 9-10h-6l0-6Z" />
    </svg>
  );
}

/**
 * Top-Right Smart Command Strip + Miniature Bound Book Widget (Tab).
 */
export function TopRightCommandCenter({
  foundSealCount,
  shopBalance,
  currentMood,
  MoodIcon,
  onCycleMood,
  onOpenFolkHall,
  onOpenBag,
  onOpenSettings,
  onOpenJourney,
  onOpenPassport,
  inviteCount = 0,
  goal,
  hideBookTracker = false,
}) {
  return (
    <div className="harbor-top-hud">
      <div className="harbor-top-actions">
        <button
          type="button"
          className="harbor-status-pill"
          onClick={onOpenPassport}
          title="Xem Hộ Chiếu & tiến trình"
          aria-label={`Tiến trình: ${foundSealCount} trên 7 Mảnh Ấn, ${shopBalance} Xu`}
        >
          <span className="harbor-status-item"><strong>{foundSealCount}/7</strong> Ấn</span>
          <i aria-hidden="true" />
          <span className="harbor-status-item"><strong>{shopBalance}</strong> Xu</span>
        </button>

        <button
          type="button"
          className="harbor-cmd-btn harbor-cmd-btn--mood"
          onClick={onCycleMood}
          title={`Đổi ánh sáng: ${currentMood.label} (Phím N)`}
          aria-label={`Đổi ánh sáng: ${currentMood.label}`}
        >
          <MoodIcon mood={currentMood.id} />
          <span className="harbor-cmd-label">{currentMood.label}</span>
          <kbd>N</kbd>
        </button>

        <button
          className="harbor-home harbor-folk-trigger harbor-cmd-btn"
          type="button"
          onClick={onOpenFolkHall}
          title="Sảnh Hội Làng: gặp bạn bè và chơi trò dân gian"
          aria-label="Sảnh Hội Làng"
        >
          <HallIcon />
          <span className="harbor-cmd-label">Hội Làng</span>
        </button>

        <button
          className="harbor-home harbor-bag-trigger harbor-cmd-btn"
          type="button"
          onClick={onOpenBag}
          aria-haspopup="dialog"
          title="Túi Hành Lý & Bộ Sưu Tập"
          aria-label={inviteCount ? `Túi Hành Lý, ${inviteCount} lời mời` : 'Túi Hành Lý'}
        >
          <BagIcon />
          <span className="harbor-cmd-label">Túi đồ</span>
          {Boolean(inviteCount) && <span className="harbor-friends-badge" aria-hidden="true">{inviteCount}</span>}
        </button>

        <button
          type="button"
          className="harbor-cmd-btn harbor-settings-trigger"
          onClick={onOpenSettings}
          aria-haspopup="dialog"
          title="Cài đặt trò chơi (Phím Esc)"
          aria-label="Mở trang cài đặt (Phím Esc)"
        >
          <GearIcon />
          <kbd>Esc</kbd>
        </button>
      </div>

      {/* Smart Miniature Bound Book Widget for Sổ Hành Trình (Tab) */}
      {!hideBookTracker && goal && (
        <button
          type="button"
          className="harbor-book-widget harbor-journey-trigger"
          onClick={onOpenJourney}
          aria-haspopup="dialog"
          title="Mở Sổ Hành Trình (Phím Tab)"
          aria-label={`Sổ Hành Trình, Hồi ${goal.chapter}: ${goal.title}. Bấm phím Tab để mở.`}
        >
          <span className="harbor-book-widget-spine" aria-hidden="true" />
          <span className="harbor-book-widget-ribbon" aria-hidden="true" />
          <span className="harbor-book-widget-icon" aria-hidden="true">
            <BookCornerIcon />
          </span>
          <span className="harbor-book-widget-copy">
            <span className="harbor-book-widget-top">
              <strong>Sổ Hành Trình</strong>
              <kbd>Tab</kbd>
            </span>
            <span className="harbor-book-widget-goal">
              <em>Hồi {goal.chapter}</em> · {goal.title}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Bottom-Center Sleek PC Command Dock + Bottom-Right Mobile Ergonomic Action Pad.
 */
export function BottomControlCenter({
  emotes,
  EmoteIcon,
  activeEmote,
  onTriggerEmote,
  onOpenWorldMap,
  onOpenJourney,
  onOpenAtlas,
  onOpenSettings,
  helm,
  modalOpen,
}) {
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [mobileSprint, setMobileSprint] = useState(false);

  const toggleSprint = () => {
    const next = !mobileSprint;
    setMobileSprint(next);
    if (helm?.current?.keys) {
      if (next) helm.current.keys.add('ShiftLeft');
      else helm.current.keys.delete('ShiftLeft');
    }
  };

  const triggerJump = () => {
    if (helm?.current) {
      helm.current.jumpQueued = true;
    }
  };

  return (
    <>
      {/* Desktop / Wide Screen Pro Command Dock (Bottom-Center) */}
      <nav className="harbor-command-dock" aria-label="Trung tâm điều khiển nhanh">
        <button type="button" className="harbor-dock-btn" onClick={onOpenWorldMap} title="Hải Đồ tương tác (Phím M)">
          <MapIcon />
          <span>Hải Đồ</span>
          <kbd>M</kbd>
        </button>
        <button type="button" className="harbor-dock-btn" onClick={onOpenJourney} title="Sổ Hành Trình (Phím Tab)">
          <BookCornerIcon />
          <span>Hành Trình</span>
          <kbd>Tab</kbd>
        </button>
        <button type="button" className="harbor-dock-btn" onClick={onOpenAtlas} title="Sổ Địa Đồ 36 vùng & Bộ Bài">
          <AtlasIcon />
          <span>Địa Đồ</span>
        </button>
        <span className="harbor-dock-sep" aria-hidden="true" />
        <div className="harbor-dock-emotes">
          {emotes.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`harbor-dock-emote${activeEmote === e.id ? ' is-active' : ''}`}
              onClick={() => onTriggerEmote(e.id)}
              title={`${e.label} (Phím ${e.key})`}
              aria-label={`${e.label} (Phím ${e.key})`}
            >
              <EmoteIcon id={e.id} />
              <kbd>{e.key}</kbd>
            </button>
          ))}
        </div>
        <span className="harbor-dock-sep" aria-hidden="true" />
        <button type="button" className="harbor-dock-btn" onClick={onOpenSettings} title="Cài đặt (Phím Esc)">
          <GearIcon />
          <span>Cài Đặt</span>
          <kbd>Esc</kbd>
        </button>
      </nav>

      {/* Mobile / Touch Ergonomic Right-Thumb Action Pad */}
      {!modalOpen && (
        <div className="harbor-mobile-pad" aria-label="Cụm thao tác nhanh cảm ứng">
          {emotesOpen && (
            <div className="harbor-mobile-emote-tray" role="menu" aria-label="Chọn biểu cảm">
              {emotes.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  role="menuitem"
                  className={`harbor-mobile-chip${activeEmote === e.id ? ' is-active' : ''}`}
                  onClick={() => {
                    onTriggerEmote(e.id);
                    setEmotesOpen(false);
                  }}
                >
                  <EmoteIcon id={e.id} />
                  <span>{e.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="harbor-mobile-pad-row">
            <button
              type="button"
              className={`harbor-pad-btn harbor-pad-btn--sub${emotesOpen ? ' is-active' : ''}`}
              onClick={() => setEmotesOpen((o) => !o)}
              aria-expanded={emotesOpen}
              aria-label="Biểu cảm nhân vật"
              title="Biểu cảm"
            >
              <EmoteSparkIcon />
            </button>

            <button
              type="button"
              className={`harbor-pad-btn harbor-pad-btn--sub${mobileSprint ? ' is-active' : ''}`}
              onClick={toggleSprint}
              aria-pressed={mobileSprint}
              aria-label={mobileSprint ? 'Đang bật chạy nhanh' : 'Bật chạy nhanh'}
              title="Chạy nhanh"
            >
              <SprintIcon />
            </button>

            <button
              type="button"
              className="harbor-pad-btn harbor-pad-btn--jump"
              onPointerDown={(e) => {
                e.preventDefault();
                triggerJump();
              }}
              onClick={triggerJump}
              aria-label="Nhảy"
              title="Nhảy"
            >
              <JumpIcon />
              <span>Nhảy</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
