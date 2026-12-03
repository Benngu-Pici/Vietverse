// Bảng Bạn bè dùng chung /profile và /game3d (docs/specs/T20.md mục 5).
// Được nạp lười (React.lazy) từ ProfilePage và GameRoute.
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatFriendCode, normalizeFriendCode } from '../../online/logic/friendCode.js';
import { friendAction } from '../../online/logic/friends.js';
import { presenceLabel } from '../../online/logic/presence.js';
import { useFriends } from '../../online/hooks/useFriends.js';
import { useOnline } from '../../online/hooks/useOnline.js';
import './online.css';

const TABS = [
  { id: 'list', label: 'Danh bạ' },
  { id: 'requests', label: 'Lời mời' },
  { id: 'search', label: 'Tìm bạn' },
  { id: 'blocked', label: 'Đã chặn' },
];

const ERROR_TEXT = {
  self: 'Đây là chính bạn.',
  already_friends: 'Hai bạn đã là bạn bè.',
  blocked: 'Bạn đang chặn người này. Bỏ chặn trước khi kết bạn.',
  pending: 'Bạn đã gửi lời mời, đang chờ trả lời.',
  too_many_pending: 'Bạn có quá nhiều lời mời đang chờ. Hãy hủy bớt rồi thử lại.',
  no_request: 'Lời mời không còn nữa.',
  not_signed_in: 'Hãy đăng nhập để kết bạn.',
  offline: 'Mất kết nối. Thử lại sau nhé.',
};
const errorText = (err) => ERROR_TEXT[err?.message] || 'Chưa thực hiện được. Thử lại sau nhé.';

const ACTION_LABEL = {
  send: 'Kết bạn',
  accept: 'Chấp nhận',
  pending: 'Đã gửi lời mời',
  already_friends: 'Đã là bạn',
  blocked: 'Đã chặn',
  self: 'Là bạn',
};

function StatusDot({ status }) {
  return <span className={`vv-friends-dot is-${status}`} aria-hidden="true" />;
}

export default function FriendsPanel({ online, me, variant = 'page', onMessage, onInviteTeam, onClose }) {
  const { ready, state, list, incomingList, outgoingList, blockedList, actions } = useFriends(online);
  const [tab, setTab] = useState('list');
  const [myProfile, setMyProfile] = useState(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(null);
  const [legacyState, setLegacyState] = useState('idle'); // idle | running | hidden
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchSeq = useRef(0);
  const mounted = useRef(true);
  const titleId = useId();
  const myUid = me?.uid || online?.store?.uid?.() || null;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    setMyProfile(null);
    if (!online || !myUid) return undefined;
    return online.profile.subscribeProfile(myUid, setMyProfile);
  }, [online, myUid]);

  // Tìm bạn: debounce 400 ms, bỏ kết quả cũ.
  useEffect(() => {
    const q = query.trim();
    const seq = ++searchSeq.current;
    if (!online || q.length < 2) {
      setResults(null);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const code = normalizeFriendCode(q);
        const found = code
          ? [await online.profile.findByCode(code)].filter((p) => p && p.uid !== myUid)
          : await online.profile.searchByName(q);
        if (mounted.current && seq === searchSeq.current) setResults(found);
      } catch {
        if (mounted.current && seq === searchSeq.current) setResults([]);
      } finally {
        if (mounted.current && seq === searchSeq.current) setSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [online, query, myUid]);

  const run = useCallback(async (key, fn, okText) => {
    setBusy(key);
    setMessage('');
    try {
      const res = await fn();
      if (mounted.current && okText) setMessage(typeof okText === 'function' ? okText(res) : okText);
    } catch (err) {
      if (mounted.current) setMessage(errorText(err));
    } finally {
      if (mounted.current) setBusy(null);
    }
  }, []);

  const copyCode = async () => {
    if (!myProfile?.friendCode) return;
    const text = formatFriendCode(myProfile.friendCode);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => { if (mounted.current) setCopied(false); }, 2000);
    } catch {
      setMessage(`Mã bạn của bạn: ${text}`);
    }
  };

  const importLegacy = () => {
    setLegacyState('running');
    run('legacy', async () => {
      try {
        const imported = await actions.importLegacy();
        if (mounted.current) setLegacyState('hidden');
        return imported;
      } catch (err) {
        if (mounted.current) setLegacyState('idle');
        throw err;
      }
    }, (imported) => (imported.length
      ? `Đã nhập ${imported.length} bạn từ bản cũ.`
      : 'Không có bạn cũ nào kết bạn hai chiều để nhập.'));
  };

  const header = (
    <div className="vv-friends-head">
      <h2 id={titleId}>{variant === 'game' ? 'Bạn bè' : 'Bạn bè Vietverse'}</h2>
      <p className="vv-friends-code">
        Mã bạn của bạn:{' '}
        <strong>{myProfile?.friendCode ? formatFriendCode(myProfile.friendCode) : '…'}</strong>
        <button type="button" className="vv-friends-btn" onClick={copyCode} disabled={!myProfile?.friendCode}>
          {copied ? 'Đã sao chép' : 'Sao chép'}
        </button>
      </p>
      {onClose && (
        <button type="button" className="vv-friends-close" onClick={onClose} aria-label="Đóng bảng Bạn bè">×</button>
      )}
    </div>
  );

  const renderTab = () => {
    if (!ready) return <p className="vv-friends-empty">Đang tải danh bạ…</p>;

    if (tab === 'list') {
      return (
        <>
          {list.length === 0 && legacyState !== 'hidden' && (
            <div className="vv-friends-legacy">
              <p>Bạn đã từng kết bạn ở Minigame? Mang danh bạ cũ sang đây.</p>
              <button type="button" className="vv-friends-btn is-primary" onClick={importLegacy} disabled={legacyState === 'running'}>
                {legacyState === 'running' ? 'Đang nhập…' : 'Nhập bạn bè từ bản cũ'}
              </button>
            </div>
          )}
          {list.length === 0 ? (
            <p className="vv-friends-empty">Chưa có bạn nào. Gửi mã bạn của bạn hoặc tìm theo tên ở thẻ "Tìm bạn".</p>
          ) : (
            <ul className="vv-friends-list">
              {list.map((f) => (
                <li key={f.uid} className="vv-friends-item">
                  <StatusDot status={f.status} />
                  <div className="vv-friends-who">
                    <strong>{f.name}</strong>
                    <span>{presenceLabel(f.status)}</span>
                  </div>
                  <div className="vv-friends-actions">
                    {onMessage && <button type="button" className="vv-friends-btn" onClick={() => onMessage(f.uid)}>Nhắn tin</button>}
                    {onInviteTeam && <button type="button" className="vv-friends-btn" onClick={() => onInviteTeam(f.uid)}>Mời vào đội</button>}
                    <details className="vv-friends-menu">
                      <summary className="vv-friends-btn" aria-label={`Tùy chọn cho ${f.name}`}>…</summary>
                      <div className="vv-friends-menu-panel">
                        <button type="button" disabled={busy === `rm-${f.uid}`}
                          onClick={() => run(`rm-${f.uid}`, () => actions.remove(f.uid), `Đã xóa ${f.name} khỏi danh bạ.`)}>
                          Xóa bạn
                        </button>
                        <button type="button" disabled={busy === `rp-${f.uid}` || !online?.chat?.report}
                          onClick={() => run(`rp-${f.uid}`, () => online.chat.report({
                            target: f.uid, channel: 'friends', text: String(f.name || '').slice(0, 240), reason: 'other',
                          }), `Đã gửi báo cáo về ${f.name}. Cảm ơn bạn.`)}>
                          Báo cáo
                        </button>
                        <button type="button" className="is-danger" disabled={busy === `bl-${f.uid}`}
                          onClick={() => run(`bl-${f.uid}`, () => actions.block(f.uid), `Đã chặn ${f.name}.`)}>
                          Chặn
                        </button>
                      </div>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }

    if (tab === 'requests') {
      return (
        <>
          <h3 className="vv-friends-sub">Lời mời đến</h3>
          {incomingList.length === 0 ? <p className="vv-friends-empty">Chưa có lời mời nào.</p> : (
            <ul className="vv-friends-list">
              {incomingList.map((r) => (
                <li key={r.uid} className="vv-friends-item">
                  <div className="vv-friends-who"><strong>{r.name}</strong><span>muốn kết bạn với bạn</span></div>
                  <div className="vv-friends-actions">
                    <button type="button" className="vv-friends-btn is-primary" disabled={busy === `ac-${r.uid}`}
                      onClick={() => run(`ac-${r.uid}`, () => actions.accept(r.uid), `Bạn và ${r.name} đã là bạn bè.`)}>
                      Chấp nhận
                    </button>
                    <button type="button" className="vv-friends-btn" disabled={busy === `de-${r.uid}`}
                      onClick={() => run(`de-${r.uid}`, () => actions.decline(r.uid))}>
                      Từ chối
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <h3 className="vv-friends-sub">Lời mời đã gửi</h3>
          {outgoingList.length === 0 ? <p className="vv-friends-empty">Không có lời mời đang chờ.</p> : (
            <ul className="vv-friends-list">
              {outgoingList.map((r) => (
                <li key={r.uid} className="vv-friends-item">
                  <div className="vv-friends-who"><strong>{r.name}</strong><span>đang chờ trả lời</span></div>
                  <div className="vv-friends-actions">
                    <button type="button" className="vv-friends-btn" disabled={busy === `ca-${r.uid}`}
                      onClick={() => run(`ca-${r.uid}`, () => actions.cancel(r.uid))}>
                      Hủy
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }

    if (tab === 'search') {
      const inputId = `${titleId}-search`;
      return (
        <>
          <label className="vv-friends-label" htmlFor={inputId}>Tên hoặc mã bạn (VV-XXXXXX)</label>
          <input
            id={inputId}
            className="vv-friends-input"
            type="search"
            autoComplete="off"
            maxLength={40}
            placeholder="Ví dụ: An Nhiên hoặc VV-ABC234"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div aria-live="polite">
            {searching && <p className="vv-friends-empty">Đang tìm…</p>}
            {!searching && results && results.length === 0 && <p className="vv-friends-empty">Không tìm thấy ai.</p>}
          </div>
          {!searching && results && results.length > 0 && (
            <ul className="vv-friends-list">
              {results.map((p) => {
                const act = friendAction({ me: myUid, target: p.uid, ...state });
                const label = act.ok ? ACTION_LABEL[act.action] : ACTION_LABEL[act.reason];
                return (
                  <li key={p.uid} className="vv-friends-item">
                    <div className="vv-friends-who">
                      <strong>{p.name}</strong>
                      <span>{p.friendCode ? formatFriendCode(p.friendCode) : ''}</span>
                    </div>
                    <div className="vv-friends-actions">
                      <button type="button" className={`vv-friends-btn${act.ok ? ' is-primary' : ''}`}
                        disabled={!act.ok || busy === `se-${p.uid}`}
                        onClick={() => run(`se-${p.uid}`, () => actions.send(p.uid),
                          (res) => (res === 'accepted' ? `Bạn và ${p.name} đã là bạn bè.` : `Đã gửi lời mời tới ${p.name}.`))}>
                        {label}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      );
    }

    return blockedList.length === 0 ? <p className="vv-friends-empty">Bạn chưa chặn ai.</p> : (
      <ul className="vv-friends-list">
        {blockedList.map((b) => (
          <li key={b.uid} className="vv-friends-item">
            <div className="vv-friends-who"><strong>{b.name}</strong></div>
            <div className="vv-friends-actions">
              <button type="button" className="vv-friends-btn" disabled={busy === `ub-${b.uid}`}
                onClick={() => run(`ub-${b.uid}`, () => actions.unblock(b.uid), `Đã bỏ chặn ${b.name}.`)}>
                Bỏ chặn
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  const body = (
    <>
      {header}
      <div className="vv-friends-tabs" role="tablist" aria-label="Mục bạn bè">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`vv-friends-tab${tab === t.id ? ' is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'requests' && incomingList.length > 0 && <span className="vv-friends-badge">{incomingList.length}</span>}
          </button>
        ))}
      </div>
      <div className="vv-friends-body" role="tabpanel">{renderTab()}</div>
      <p className="vv-friends-msg" role="status" aria-live="polite">{message}</p>
    </>
  );

  if (variant === 'game') {
    return (
      <div className="vv-friends-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
        <section className="vv-friends-panel is-game" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          {body}
        </section>
      </div>
    );
  }
  return <section className="vv-friends-panel is-page" aria-labelledby={titleId}>{body}</section>;
}

/**
 * Mục "Bạn bè Vietverse" cho /profile: tự khởi động online (useOnline, playing:false) rồi hiện FriendsPanel.
 * Nạp lười từ ProfilePage để chunk trang chủ không đổi.
 */
export function ProfileFriendsSection({ uid, name, color, look }) {
  const { online, status, reason, enabled, setEnabled } = useOnline({ uid, name, color, look, playing: false });

  if (status === 'ready' && online) {
    return (
      <div className="vv-friends-section">
        <FriendsPanel online={online} me={{ uid, name }} variant="page" />
        <button type="button" className="vv-friends-btn vv-friends-toggle" onClick={() => setEnabled(false)}>
          Tắt trực tuyến
        </button>
      </div>
    );
  }

  let text = 'Đang kết nối…';
  if (status === 'error') text = 'Chưa kết nối được chế độ trực tuyến. Tải lại trang để thử lại.';
  else if (status === 'off' && reason === 'user_off') text = 'Bạn đang tắt chế độ trực tuyến.';
  else if (status === 'off' && reason === 'kill_switch') text = 'Chế độ trực tuyến đang tạm nghỉ.';
  else if (status === 'off' && reason === 'offline_param') text = 'Đang chơi ngoại tuyến (?offline).';
  else if (status === 'off' && reason === 'guest') text = 'Đăng nhập để kết bạn.';

  return (
    <section className="vv-friends-panel is-page" aria-label="Bạn bè Vietverse">
      <div className="vv-friends-head"><h2>Bạn bè Vietverse</h2></div>
      <p className="vv-friends-empty" role="status">{text}</p>
      {status === 'off' && reason === 'user_off' && !enabled && (
        <button type="button" className="vv-friends-btn is-primary" onClick={() => setEnabled(true)}>Bật trực tuyến</button>
      )}
      {status === 'off' && reason === 'guest' && <Link className="vv-friends-btn" to="/profile?login=1">Đăng nhập</Link>}
    </section>
  );
}
