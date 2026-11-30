import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { get, onValue, ref, set, update } from 'firebase/database';
import { auth, googleProvider, rtdb } from '../config/firebase';
import Navbar from '../components/Navbar';
import './ProfilePage.css';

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

  const handleSaveName = async () => {
    const newName = nameInput.trim();
    if (!newName) {
      showToast('Vui lòng nhập tên!', 'error');
      return;
    }
    if (!user) return;
    await update(ref(rtdb, `players/${user.uid}`), { name: newName });
    showToast('✅ Đã lưu tên!', 'success');
  };

  const handleSkinAction = async (skin, isOwned) => {
    if (!playerData || !user) return;
    const playerRef = ref(rtdb, `players/${user.uid}`);
    const coins = playerData.coins || 0;
    const owned = playerData.purchasedSkins || { blue: true };

    if (isOwned) {
      await update(playerRef, { color: skin.color });
      showToast(`✅ Đã trang bị skin ${skin.name}!`, 'success');
    } else if (coins >= skin.price) {
      await update(playerRef, {
        coins: coins - skin.price,
        color: skin.color,
        purchasedSkins: { ...owned, [skin.color]: true },
      });
      showToast(`🎉 Mua thành công skin ${skin.name}!`, 'success');
    }
  };

  const coins = playerData?.coins || 0;
  const color = playerData?.color || 'blue';
  const owned = playerData?.purchasedSkins || { blue: true };

  return (
    <div className="profile-page">
      {loadingAuth && (
        <div className="loading-overlay">
          <div className="spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600 }}>
            Đang kiểm tra đăng nhập...
          </p>
        </div>
      )}

      {!loadingAuth && !user && (
        <div className="auth-overlay">
          <form className="auth-box" onSubmit={handleAuthSubmit}>
            <div className="auth-logo">🏮</div>
            <h1>VIETVERSE</h1>
            <p>Đăng nhập để xem hồ sơ của bạn</p>

            <input
              className="auth-input"
              type="email"
              placeholder="Email của bạn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="auth-input"
              type="password"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="auth-btn" type="submit">
              {authMode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
            </button>

            <div className="auth-divider">hoặc</div>

            <button className="auth-btn google" type="button" onClick={handleGoogleSignIn}>
              🔵 Tiếp tục với Google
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

            <div className="auth-error">{authError}</div>
            <Link to="/" className="auth-back-home">
              ← Quay về Trang chủ
            </Link>
          </form>
        </div>
      )}

      {!loadingAuth && user && (
        <>
          <Navbar position="sticky" activePath="/profile" />

          <div className="page">
            <div className="avatar-layout">
              <div>
                <div className="avatar-preview-card">
                  <div className="avatar-character">
                    <div className="avatar-shadow" />
                    <div
                      className="avatar-sprite"
                      style={{ backgroundPositionY: `${COLOR_SPRITE_Y[color] || 0}px` }}
                    />
                  </div>
                  <div className="avatar-name">{playerData?.name || 'Player'}</div>
                  <div className="avatar-email">{user.email || '—'}</div>
                  <input
                    className="avatar-name-input"
                    maxLength={12}
                    placeholder="Tên hiển thị"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                  />
                  <button className="save-name-btn" type="button" onClick={handleSaveName}>
                    💾 Lưu tên
                  </button>
                  <div className="coins-info">
                    <div className="coins-big">💰 {coins}</div>
                    <div className="coins-label">Xu hiện có — thu thập trong các map</div>
                  </div>
                </div>
              </div>

              <div className="skin-panel">
                <h3>🎨 Cửa hàng Skin</h3>
                <p>Mua skin mới bằng xu thu thập được khi chơi trong các map.</p>
                <div className="skin-grid">
                  {SKIN_DATA.map((skin) => {
                    const isOwned = !!owned[skin.color];
                    const isEquipped = color === skin.color;
                    const canAfford = coins >= skin.price;

                    let btnClass = 'disabled';
                    let btnText = `Thiếu ${skin.price - coins} xu`;
                    if (isEquipped) {
                      btnClass = 'equipped-state';
                      btnText = '✓ Đang dùng';
                    } else if (isOwned) {
                      btnClass = 'equip';
                      btnText = 'Trang bị';
                    } else if (canAfford) {
                      btnClass = 'buy';
                      btnText = `Mua ${skin.price} xu`;
                    }

                    return (
                      <div
                        key={skin.color}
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
                          <span className="skin-badge price">💰 {skin.price} xu</span>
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
              </div>
            </div>
          </div>

          <div className="bottom-util-bar">
            <div className="bub-card">
              💰 <span className="bub-coins">{coins}</span> xu
            </div>
            <Link className="bub-friends-btn" to="/minigame">
              👥 Bạn bè {friendReqCount > 0 && <span className="nav-badge">{friendReqCount}</span>}
            </Link>
            <button className="bub-logout-btn" type="button" onClick={() => signOut(auth)}>
              Đăng xuất
            </button>
          </div>
        </>
      )}

      {toast && <div className={`vv-toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
