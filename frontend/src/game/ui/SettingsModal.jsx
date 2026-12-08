import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const TABS = [
  { id: 'audio', label: 'Âm thanh' },
  { id: 'graphics', label: 'Đồ họa' },
  { id: 'controls', label: 'Điều khiển' },
  { id: 'system', label: 'Hệ thống' },
];

const QUALITY_OPTIONS = [
  { id: 'auto', name: 'Tự động', desc: 'Tự cân chỉnh độ nét theo tốc độ khung hình.' },
  { id: 'high', name: 'Đầy đủ', desc: 'Đổ bóng rõ và độ phân giải sắc nét cho PC.' },
  { id: 'low', name: 'Tiết kiệm', desc: 'Tối ưu pin và mượt mà trên điện thoại.' },
];

const MOOD_OPTIONS = [
  { id: 0, name: 'Nắng sớm', desc: 'Ánh sáng ban mai trong trẻo trên 5 đảo.' },
  { id: 1, name: 'Hoàng hôn', desc: 'Sắc chiều ấm áp phủ lên mặt sông.' },
  { id: 2, name: 'Đêm đèn lồng', desc: 'Thắp Đèn Lồng Ký Ức, soi Dấu Mực Ẩn.' },
];

const KEYBINDINGS = [
  ['W A S D / Mũi tên', 'Di chuyển nhân vật hoặc chèo thuyền'],
  ['Shift', 'Chạy nhanh trên đảo'],
  ['Space', 'Nhảy qua bậc thềm / vật cản'],
  ['E', 'Trò chuyện NPC, lên/xuống thuyền, mở Bàn Triện'],
  ['F', 'Đào kho báu, câu cá, gõ Trống Đồng, thắp trụ đèn'],
  ['Tab', 'Mở / đóng Sổ Hành Trình'],
  ['M', 'Mở Hải Đồ tương tác (phóng to & kéo thả)'],
  ['N', 'Chuyển đổi thời gian (Sáng · Chiều · Đêm)'],
  ['1 · 2 · 3 · 4', 'Biểu cảm: Vẫy chào · Nựng Rồng · Xoay vui · Ngồi nghỉ'],
  ['Enter', 'Mở khung trò chuyện trực tuyến'],
  ['Esc', 'Mở / đóng Cài đặt hoặc thoát hộp thoại'],
];

export default function SettingsModal({
  onClose,
  soundEnabled,
  onToggleSound,
  volume,
  onChangeVolume,
  musicEnabled,
  onToggleMusic,
  qualityChoice,
  onChangeQuality,
  moodIdx,
  onSelectMood,
  showKeyHints,
  onToggleKeyHints,
  demo,
  userInfo,
  onlineStatus,
  onlineReason,
  onlineReady,
  onlineEnabled,
  onToggleOnline,
  room,
  onOpenFriends,
  onOpenTeam,
  onOpenMatch,
  incomingCount = 0,
  teamInboxCount = 0,
  teamMemberCount = 0,
  hasActiveMatch = false,
}) {
  const [tab, setTab] = useState('audio');

  return (
    <div
      className="vv-modal-backdrop harbor-settings-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="harbor-settings-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="vv-modal-card harbor-settings-card">
        <header className="vv-modal-head harbor-settings-head">
          <div className="vv-modal-kicker">
            <span>TRUNG TÂM HỆ THỐNG · BẾN VẠN SẮC</span>
            <h2 id="harbor-settings-title">Cài Đặt Trò Chơi</h2>
          </div>
          <button
            type="button"
            className="harbor-emote-btn"
            onClick={onClose}
            aria-label="Đóng cài đặt"
          >
            Tiếp tục <kbd>Esc</kbd>
          </button>
        </header>

        <div className="harbor-settings-layout">
          <nav className="harbor-settings-nav" role="tablist" aria-label="Danh mục cài đặt">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`harbor-settings-tab${tab === item.id ? ' is-active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="harbor-settings-body">
            {tab === 'audio' && (
              <div className="harbor-settings-group">
                <div className="harbor-setting-row">
                  <div>
                    <strong>Âm thanh môi trường & hiệu ứng</strong>
                    <p>Sóng sông, bước chân, tiếng trống đồng và hiệu ứng mở rương.</p>
                  </div>
                  <button
                    type="button"
                    className={`harbor-switch${soundEnabled ? ' is-on' : ''}`}
                    role="switch"
                    aria-checked={soundEnabled}
                    onClick={onToggleSound}
                  >
                    <span>{soundEnabled ? 'Đang bật' : 'Đang tắt'}</span>
                  </button>
                </div>

                <div className="harbor-setting-row harbor-setting-row--slider">
                  <div>
                    <strong>Âm lượng tổng</strong>
                    <p>Điều chỉnh mức âm thanh của toàn bộ Bến Vạn Sắc.</p>
                  </div>
                  <div className="harbor-setting-slider">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volume}
                      aria-label="Âm lượng tổng"
                      aria-valuetext={`${volume}%`}
                      onChange={(e) => onChangeVolume(e.currentTarget.valueAsNumber)}
                    />
                    <span>{volume}%</span>
                  </div>
                </div>

                <div className="harbor-setting-row">
                  <div>
                    <strong>Nhạc nền theo từng vùng đảo</strong>
                    <p>Giai điệu riêng cho 5 vùng đảo, tự hạ êm khi mở hội thoại.</p>
                  </div>
                  <button
                    type="button"
                    className={`harbor-switch${musicEnabled ? ' is-on' : ''}`}
                    role="switch"
                    aria-checked={musicEnabled}
                    onClick={onToggleMusic}
                  >
                    <span>{musicEnabled ? 'Đang bật' : 'Đang tắt'}</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'graphics' && (
              <div className="harbor-settings-group">
                <div className="harbor-setting-block">
                  <strong>Chất lượng hình ảnh 3D</strong>
                  <div className="harbor-setting-choices">
                    {QUALITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`harbor-choice-card${qualityChoice === opt.id ? ' is-active' : ''}`}
                        aria-pressed={qualityChoice === opt.id}
                        onClick={() => onChangeQuality(opt.id)}
                      >
                        <strong>{opt.name}</strong>
                        <span>{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="harbor-setting-block">
                  <strong>Ánh sáng & thời gian trong ngày</strong>
                  <div className="harbor-setting-choices">
                    {MOOD_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`harbor-choice-card${moodIdx === opt.id ? ' is-active' : ''}`}
                        aria-pressed={moodIdx === opt.id}
                        onClick={() => onSelectMood(opt.id)}
                      >
                        <strong>{opt.name}</strong>
                        <span>{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="harbor-setting-row">
                  <div>
                    <strong>Thanh gợi ý phím tắt (PC)</strong>
                    <p>Hiển thị dải phím tắt gọn ở góc dưới trái màn hình.</p>
                  </div>
                  <button
                    type="button"
                    className={`harbor-switch${showKeyHints ? ' is-on' : ''}`}
                    role="switch"
                    aria-checked={showKeyHints}
                    onClick={onToggleKeyHints}
                  >
                    <span>{showKeyHints ? 'Đang hiện' : 'Đã ẩn'}</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'controls' && (
              <div className="harbor-settings-group">
                <div className="harbor-setting-block">
                  <strong>Phím tắt máy tính (PC)</strong>
                  <dl className="harbor-keybind-list">
                    {KEYBINDINGS.map(([keys, desc]) => (
                      <div key={keys}>
                        <dt><kbd>{keys}</kbd></dt>
                        <dd>{desc}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="harbor-setting-block">
                  <strong>Thao tác điện thoại & cảm ứng</strong>
                  <ul className="harbor-touch-guide">
                    <li><strong>Góc dưới trái:</strong> Cần điều khiển di chuyển 360° & khung trò chuyện.</li>
                    <li><strong>Góc dưới phải:</strong> Nút Nhảy, Chạy nhanh, Biểu cảm và nút Tương tác ngữ cảnh.</li>
                    <li><strong>Góc trên trái:</strong> Bản đồ mini (chạm để mở Hải Đồ kéo thả & chụm 2 ngón phóng to).</li>
                    <li><strong>Góc trên phải:</strong> Cuốn Sổ Hành Trình, Túi Hành Lý và nút Cài đặt bánh răng.</li>
                  </ul>
                </div>
              </div>
            )}

            {tab === 'system' && (
              <div className="harbor-settings-group">
                {!demo && userInfo?.wallet !== 'loading' && (
                  <div className="harbor-setting-block">
                    <strong>Kết nối trực tuyến & cộng đồng</strong>
                    <div className="harbor-setting-online">
                      {onlineReason === 'guest' ? (
                        <Link to="/profile" className="vv-btn-primary">
                          Đăng nhập để chơi cùng bạn bè
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className={`harbor-home harbor-online-pill is-${onlineStatus}`}
                          onClick={onToggleOnline}
                          disabled={onlineReason === 'offline_param' || onlineReason === 'kill_switch'}
                          aria-pressed={onlineReady}
                        >
                          <span className="harbor-online-dot" aria-hidden="true" />
                          {onlineReady
                            ? (room?.joinError ? 'Thử vào phòng lại' : room?.roomId ? `Trực tuyến · Phòng ${room.roomId}` : 'Đang vào phòng…')
                            : onlineStatus === 'connecting' ? 'Đang kết nối…' : 'Ngoại tuyến (Bấm để bật)'}
                        </button>
                      )}

                      {onlineReady && (
                        <div className="harbor-setting-social-row">
                          <button type="button" className="vv-btn-secondary" onClick={() => { onClose(); onOpenFriends(); }}>
                            Bạn bè {incomingCount > 0 ? `(${incomingCount})` : ''}
                          </button>
                          <button type="button" className="vv-btn-secondary" onClick={() => { onClose(); onOpenTeam(); }}>
                            Đội {teamMemberCount > 0 ? `${teamMemberCount}/4` : ''}{teamInboxCount > 0 ? ` · +${teamInboxCount}` : ''}
                          </button>
                          {room?.roomId && (
                            <button type="button" className="vv-btn-secondary" onClick={() => { onClose(); onOpenMatch(); }}>
                              Trò chơi {hasActiveMatch ? '•' : ''}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="harbor-setting-block">
                  <strong>Tài khoản & Điều hướng</strong>
                  <div className="harbor-setting-links">
                    <Link to="/profile#nhan-vat" className="vv-btn-secondary">
                      Tùy chỉnh nhân vật ({userInfo?.name || 'Nhà Khám Phá'})
                    </Link>
                    <Link to="/" className="vv-btn-ghost">
                      ← Về trang chủ Vietverse
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="harbor-settings-foot">
          <span>Quần Đảo Bến Vạn Sắc · Vietverse 3D</span>
          <button type="button" className="vv-btn-primary" onClick={onClose}>
            Tiếp tục khám phá
          </button>
        </footer>
      </section>
    </div>
  );
}
