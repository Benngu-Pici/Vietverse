import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { guestLookKey, readGuestLook } from '../game/actors/appearance';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { get, onValue, ref, set, update } from 'firebase/database';
import { auth, googleProvider, rtdb } from '../config/firebase';
import VV from '../utils/vvLearn';
import Navbar from '../components/Navbar';
// Dừng presence trước khi đăng xuất (nạp lười, dùng chung instance với useOnline; không vào chunk trang chủ).
async function stopOnlineThenSignOut() {
  try {
    const { shutdownOnline } = await import('../online/shutdown.js');
    await shutdownOnline();
  } catch {
    // Không tải được module dọn dẹp: vẫn đăng xuất bình thường.
  }
  return signOut(auth);
}
import './ProfilePage.css';

const Wardrobe = React.lazy(() => import('../adventure/Wardrobe'));
// T20: mục Bạn bè Vietverse (online nạp lười, không vào chunk trang chủ).
const ProfileFriends = React.lazy(() =>
  import('../components/online/FriendsPanel.jsx').then((m) => ({ default: m.ProfileFriendsSection }))
);

const SKIN_DATA = [
  { color: 'blue', name: 'Xanh Dương', price: 0, spriteY: 0 },
  { color: 'red', name: 'Đỏ Rực', price: 10, spriteY: -16 },
  { color: 'orange', name: 'Cam Nắng', price: 15, spriteY: -32 },
  { color: 'yellow', name: 'Vàng Óng', price: 20, spriteY: -48 },
  { color: 'green', name: 'Xanh Lá', price: 25, spriteY: -64 },
  { color: 'purple', name: 'Tím Hoàng', price: 30, spriteY: -80 },
];

const COLOR_SPRITE_Y = {
  blue: 0,
  red: -16,
  orange: -32,
  yellow: -48,
  green: -64,
  purple: -80,
};

function generateName() {
  const adj = ['COOL', 'SWIFT', 'BRAVE', 'WILD', 'BOLD', 'DARK', 'SWIFT'];
  const noun = ['BEAR', 'WOLF', 'HAWK', 'LION', 'TIGER', 'PANDA', 'EAGLE'];
  return `${adj[Math.floor(Math.random() * adj.length)]} ${noun[Math.floor(Math.random() * noun.length)]}`;
}

const AUTH_ERR_MSGS = {
  'auth/user-not-found': 'Không tìm thấy tài khoản.',
  'auth/wrong-password': 'Mật khẩu không đúng.',
  'auth/email-already-in-use': 'Email đã được sử dụng.',
  'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.',
  'auth/invalid-email': 'Email không hợp lệ.',
};

export default function ProfilePage() {
  const [params] = useSearchParams();
  const [guestLook, setGuestLook] = useState(readGuestLook);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [user, setUser] = useState(null);
  const [playerData, setPlayerData] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [friendReqCount, setFriendReqCount] = useState(0);

  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.msg === msg ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    document.title = 'Vietverse | Hồ Sơ Cá Nhân';
    let unsubPlayer = null;
    let unsubReq = null;

    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (unsubPlayer) {
        unsubPlayer();
        unsubPlayer = null;
      }
      if (unsubReq) {
        unsubReq();
        unsubReq = null;
      }

      if (u) {
        setUser(u);
        const playerRef = ref(rtdb, `players/${u.uid}`);
        const snap = await get(playerRef);
        if (!snap.exists()) {
          await set(playerRef, {
            id: u.uid,
            name: generateName(),
            email: u.email || '',
            color: 'blue',
            coins: 0,
            exp: 0,
            level: 1,
            purchasedSkins: { blue: true },
            direction: 'right',
            x: 1,
            y: 4,
            px: 24,
            py: 72,
          });
        }
        unsubPlayer = onValue(playerRef, (s) => {
          const val = s.val();
          if (val) {
            setPlayerData(val);
            setNameInput(val.name || 'Player');
          }
        });
        unsubReq = onValue(ref(rtdb, `friendRequests/${u.uid}`), (s) => {
          setFriendReqCount(Object.keys(s.val() || {}).length);
        });
      } else {
        setUser(null);
        setPlayerData(null);
      }
      setLoadingAuth(false);
    });

    return () => {
      unsubAuth();
      if (unsubPlayer) unsubPlayer();
      if (unsubReq) unsubReq();
    };
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setAuthError(AUTH_ERR_MSGS[err.code] || err.message);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    const newName = nameInput.trim();
    if (!newName) {
      showToast('Vui lòng nhập tên hiển thị!', 'error');
      return;
    }
    if (!user) return;
    await update(ref(rtdb, `players/${user.uid}`), { name: newName });
    showToast('Đã cập nhật tên hiển thị thành công!', 'success');
  };

  const handleSkinAction = async (skin, isOwned) => {
    if (!playerData || !user) return;
    const playerRef = ref(rtdb, `players/${user.uid}`);
    const coins = playerData.coins || 0;
    const owned = playerData.purchasedSkins || { blue: true };

    if (isOwned) {
      await update(playerRef, { color: skin.color });
      showToast(`Đã trang bị trang phục ${skin.name}!`, 'success');
    } else if (coins >= skin.price) {
      await update(playerRef, {
        coins: coins - skin.price,
        color: skin.color,
        purchasedSkins: { ...owned, [skin.color]: true },
      });
      showToast(`Mở khóa thành công trang phục ${skin.name}!`, 'success');
    }
  };

  const coins = playerData?.coins || 0;
  const color = playerData?.color || 'blue';
  const owned = playerData?.purchasedSkins || { blue: true };
  const ownedCount = SKIN_DATA.filter((s) => owned[s.color]).length;
  const lvInfo = VV.levelInfo(playerData?.exp || 0);

  return (
    <div className="profile-page">
      {loadingAuth && (
        <div className="loading-overlay">
          <div className="spinner" />
          <p style={{ color: 'var(--vv-ink-muted)', fontSize: 14, fontWeight: 600 }}>
            Đang kiểm tra trạng thái đăng nhập...
          </p>
        </div>
      )}

      {!loadingAuth && !user && !params.has('login') && <>
        <Navbar position="sticky" activePath="/profile" />
        <main className="page">
          <div className="profile-top-bar"><div className="profile-heading"><h1>Hồ sơ nhà khám phá</h1><p>Nhân vật khách được lưu trên trình duyệt này.</p></div>
          <Link className="action-pill" to="/profile?login=1">Đăng nhập</Link></div>
          <React.Suspense fallback={<p>Đang mở tủ đồ…</p>}>
            <Wardrobe look={guestLook} onSave={next => {
              localStorage.setItem(guestLookKey, JSON.stringify(next));
              setGuestLook(next);
            }} />
          </React.Suspense>
        </main>
      </>}
      {!loadingAuth && !user && params.has('login') && (
        <div className="auth-overlay">
          <form className="auth-box" onSubmit={handleAuthSubmit}>
            <img src="/assets/images/logo.png" alt="Vietverse" className="auth-brand-logo" />
            <h1>VIETVERSE</h1>
            <p>Đăng nhập để quản lý hồ sơ, xu thưởng và nhân vật của bạn</p>

            <input
              className="auth-input"
              type="email"
              placeholder="Email của bạn"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="auth-input"
              type="password"
              placeholder="Mật khẩu"
              autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="auth-btn" type="submit">
              {authMode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
            </button>

            <div className="auth-divider">hoặc</div>

            <button className="auth-btn google" type="button" onClick={handleGoogleSignIn}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
              </svg>
              Tiếp tục với Google
            </button>

            <div className="auth-toggle">
              {authMode === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
                  setAuthError('');
                }}
              >
                {authMode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
              </button>
            </div>

            <div className="auth-error" role="alert">
              {authError}
            </div>
            <Link to="/profile" className="auth-back-home">
              ← Về tủ đồ
            </Link>
          </form>
        </div>
      )}

      {!loadingAuth && user && (
        <>
          <Navbar position="sticky" activePath="/profile" />

          <main className="page">
            <div className="profile-top-bar">
              <div className="profile-heading">
                <h1>Hồ Sơ Nhà Khám Phá</h1>
                <p>Tùy chỉnh nhân vật, theo dõi điểm kinh nghiệm và mở khóa trang phục mới.</p>
              </div>
              <div className="profile-actions">
                <Link className="action-pill" to="/minigame">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 00-3-3.87" />
                    <path d="M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  Bạn bè &amp; Minigame
                  {friendReqCount > 0 && <span className="nav-badge">{friendReqCount}</span>}
                </Link>
                <button className="action-pill danger" type="button" onClick={stopOnlineThenSignOut}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Đăng xuất
                </button>
              </div>
            </div>

            {playerData && <React.Suspense fallback={<p>Đang mở tủ đồ…</p>}>
              <Wardrobe key={user.uid} look={playerData.adventureLook} onSave={next =>
                update(ref(rtdb, 'players/' + user.uid), { adventureLook: next })
              } />
            </React.Suspense>}
            <div className="avatar-layout">
              <section className="avatar-preview-card">
                <div className="avatar-stage">
                  <div className="avatar-character">
                    <div className="avatar-shadow" />
                    <div
                      className="avatar-sprite"
                      style={{ backgroundPositionY: `${COLOR_SPRITE_Y[color] || 0}px` }}
                    />
                  </div>
                </div>
                <div className="avatar-name">{playerData?.name || 'Player'}</div>
                <div className="avatar-email">{user.email || '—'}</div>

                <div className="exp-box">
                  <div className="exp-head">
                    <span className="exp-level">Cấp {lvInfo.level}</span>
                    <span className="exp-num">
                      {lvInfo.cur} / {lvInfo.need} EXP
                    </span>
                  </div>
                  <div className="exp-bar">
                    <div className="exp-fill" style={{ width: `${lvInfo.pct}%` }} />
                  </div>
                </div>

                <div className="mini-stats">
                  <div className="mini-stat">
                    <div className="mini-stat-val">{coins}</div>
                    <div className="mini-stat-label">Xu thưởng</div>
                  </div>
                  <div className="mini-stat">
                    <div className="mini-stat-val crimson">
                      {ownedCount}/{SKIN_DATA.length}
                    </div>
                    <div className="mini-stat-label">Trang phục</div>
                  </div>
                </div>

                <form className="name-form-row" onSubmit={handleSaveName}>
                  <input
                    className="avatar-name-input"
                    maxLength={12}
                    placeholder="Tên hiển thị"
                    aria-label="Tên hiển thị"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                  />
                  <button className="save-name-btn" type="submit">
                    Lưu tên
                  </button>
                </form>
              </section>

              <section className="skin-panel">
                <div className="skin-panel-head">
                  <div>
                    <h3>Cửa Hàng Trang Phục</h3>
                    <p>Sử dụng xu thu thập được từ các bản đồ và câu hỏi văn hóa để mở khóa.</p>
                  </div>
                </div>

                <div className="skin-grid">
                  {SKIN_DATA.map((skin, idx) => {
                    const isOwned = !!owned[skin.color];
                    const isEquipped = color === skin.color;
                    const canAfford = coins >= skin.price;

                    let btnClass = 'disabled';
                    let btnText = `Thiếu ${skin.price - coins} xu`;
                    if (isEquipped) {
                      btnClass = 'equipped-state';
                      btnText = 'Đang trang bị';
                    } else if (isOwned) {
                      btnClass = 'equip';
                      btnText = 'Trang bị';
                    } else if (canAfford) {
                      btnClass = 'buy';
                      btnText = `Mở khóa · ${skin.price} xu`;
                    }

                    return (
                      <div
                        key={skin.color}
                        style={{ animationDelay: `${idx * 55}ms` }}
                        className={`skin-card ${isEquipped ? 'equipped' : isOwned ? 'owned' : ''}`}
                      >
                        <div className="skin-sprite-wrap">
                          <div className="skin-shadow" />
                          <div className="skin-sprite" style={{ backgroundPositionY: `${skin.spriteY}px` }} />
                        </div>

                        {skin.price === 0 ? (
                          <span className="skin-badge free">MIỄN PHÍ</span>
                        ) : isOwned ? (
                          <span className="skin-badge owned-badge">ĐÃ SỞ HỮU</span>
                        ) : (
                          <span className="skin-badge price">{skin.price} xu</span>
                        )}

                        <div className="skin-color-name">{skin.name}</div>
                        <button
                          type="button"
                          className={`skin-action-btn ${btnClass}`}
                          disabled={isEquipped || (!isOwned && !canAfford)}
                          onClick={() => handleSkinAction(skin, isOwned)}
                        >
                          {btnText}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {playerData && <React.Suspense fallback={<p>Đang mở danh bạ…</p>}>
              <ProfileFriends key={user.uid} uid={user.uid} name={playerData.name || ''}
                color={playerData.color} look={playerData.adventureLook} />
            </React.Suspense>}
          </main>
        </>
      )}

      {toast && <div className={`vv-toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
