// Panel chat trong /game3d (docs/specs/T31.md mục 1, 4). Văn bản người dùng chỉ render bằng text node.
import { useEffect, useRef, useState } from 'react';
import { REPORT_REASONS } from '../../online/config.js';
import { useChat } from '../../online/hooks/useChat.js';
import './online.css';

const REASON_LABELS = {
  spam: 'Làm phiền, spam',
  harass: 'Quấy rối',
  inappropriate: 'Nội dung không phù hợp',
  other: 'Lý do khác',
};

const FALLBACK_NAME = 'Nhà Khám Phá';

function errorText(code) {
  if (!code) return '';
  if (code.startsWith('too_fast:')) return `Chờ ${code.split(':')[1]} giây rồi gửi tiếp`;
  if (code === 'not_friends') return 'Chỉ nhắn riêng được với bạn bè';
  if (code === 'blocked') return 'Không gửi được vì đã chặn nhau';
  if (code === 'not_signed_in') return 'Hãy đăng nhập để trò chuyện';
  if (code === 'not_member') return 'Bạn không còn ở trong đội này';
  return 'Chưa gửi được, hãy thử lại sau';
}

const pad2 = (n) => String(n).padStart(2, '0');
function hhmm(at) {
  if (typeof at !== 'number') return '';
  const d = new Date(at);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const isTypingTarget = (el) => {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || el.isContentEditable;
};

/** Menu cho một người gửi: Báo cáo / Chặn / Kết bạn. */
function SenderMenu({ msg, channel, isFriend, onReport, onBlock, onAddFriend, onClose }) {
  const [mode, setMode] = useState('menu');
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState('');
  const [done, setDone] = useState('');
  const firstRef = useRef(null);

  useEffect(() => { firstRef.current?.focus(); }, [mode]);

  if (done) {
    return (
      <div className="vv-chat-menu" role="status">
        <span>{done}</span>
        <button type="button" ref={firstRef} onClick={onClose}>Đóng</button>
      </div>
    );
  }

  if (mode === 'report') {
    return (
      <form
        className="vv-chat-menu vv-chat-report"
        onSubmit={async (e) => {
          e.preventDefault();
          const id = await onReport({
            target: msg.from,
            channel,
            messageId: msg.id || '',
            text: msg.text || '',
            reason,
            note: note.trim() || undefined,
          });
          setDone(id ? 'Đã gửi báo cáo. Cảm ơn bạn!' : 'Chưa gửi được báo cáo');
        }}
      >
        <fieldset>
          <legend>Báo cáo tin nhắn</legend>
          {REPORT_REASONS.map((r, i) => (
            <label key={r}>
              <input
                ref={i === 0 ? firstRef : undefined}
                type="radio"
                name={`vv-chat-reason-${msg.id}`}
                value={r}
                checked={reason === r}
                onChange={() => setReason(r)}
              />
              {REASON_LABELS[r] || r}
            </label>
          ))}
        </fieldset>
        <label className="vv-chat-note">
          Ghi chú (không bắt buộc)
          <input type="text" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="vv-chat-menu-row">
          <button type="submit" className="is-primary">Gửi báo cáo</button>
          <button type="button" onClick={onClose}>Hủy</button>
        </div>
      </form>
    );
  }

  return (
    <div className="vv-chat-menu" role="menu" aria-label={`Tùy chọn với ${msg.name || FALLBACK_NAME}`}>
      <button type="button" role="menuitem" ref={firstRef} onClick={() => setMode('report')}>Báo cáo</button>
      <button
        type="button"
        role="menuitem"
        className="is-danger"
        onClick={async () => { await onBlock(msg.from); setDone('Đã chặn. Bạn sẽ không thấy tin của người này.'); }}
      >
        Chặn
      </button>
      {!isFriend && (
        <button
          type="button"
          role="menuitem"
          onClick={async () => {
            const res = await onAddFriend(msg.from);
            setDone(res === 'accepted' ? 'Hai bạn đã là bạn bè' : res ? 'Đã gửi lời mời kết bạn' : 'Chưa gửi được lời mời');
          }}
        >
          Kết bạn
        </button>
      )}
      <button type="button" role="menuitem" onClick={onClose}>Đóng</button>
    </div>
  );
}

export default function ChatPanel({ online, me, regionId, regionLabel, onBubbles, teamId = null }) {
  // T33: tab Đội chỉ hiện khi có đội; kênh 'team:<teamId>'.
  const chat = useChat(online, { uid: me?.uid, name: me?.name, regionId, teamId });
  const { view, dispatch, channel, messages, conversations, friends, unread, send, error, report, block, addFriend, bubbles } = chat;
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [menuFor, setMenuFor] = useState(null);
  const [arrival, setArrival] = useState(null);
  const [names, setNames] = useState({});
  const prevRegion = useRef(regionId);

  // Bong bóng cho T32.
  useEffect(() => { onBubbles?.(bubbles); }, [bubbles, onBubbles]);

  // Dòng hệ thống khi đến vùng mới.
  useEffect(() => {
    if (prevRegion.current === regionId) return;
    prevRegion.current = regionId;
    if (regionLabel) setArrival({ regionId, text: `Bạn đã đến ${regionLabel}` });
  }, [regionId, regionLabel]);

  // Tên cho danh sách hội thoại (đọc hồ sơ công khai một lần mỗi uid).
  const convKey = conversations.map((c) => c.uid).join('|');
  useEffect(() => {
    if (!online) return undefined;
    let active = true;
    const missing = conversations.map((c) => c.uid).filter((u) => !(u in names));
    if (!missing.length) return undefined;
    Promise.all(missing.map((u) => online.profile.getProfile(u).catch(() => null))).then((list) => {
      if (!active) return;
      setNames((prev) => {
        const next = { ...prev };
        missing.forEach((u, i) => { next[u] = list[i]?.name || FALLBACK_NAME; });
        return next;
      });
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, convKey]);

  // Enter mở panel + focus ô nhập (khi không đang gõ ở ô khác).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Enter' || e.isComposing || isTypingTarget(e.target)) return;
      if (document.querySelector('[role="dialog"], dialog[open], .vv-modal-backdrop')) return;
      e.preventDefault();
      dispatch({ type: 'open', open: true });
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  // Cuộn xuống tin mới nhất.
  const lastId = messages.length ? messages[messages.length - 1].id : '';
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId, view.open, channel]);

  const collapse = () => {
    setMenuFor(null);
    dispatch({ type: 'open', open: false });
    inputRef.current?.blur();
  };

  const draft = (channel && view.drafts[channel]) || '';
  const latest = messages.length ? messages[messages.length - 1] : null;
  const canType = Boolean(channel);
  const dmName = view.dmWith ? names[view.dmWith] || FALLBACK_NAME : '';

  if (!view.open) {
    return (
      <section className="vv-chat is-collapsed" aria-label="Trò chuyện">
        <button
          type="button"
          className="vv-chat-toggle"
          onClick={() => {
            dispatch({ type: 'open', open: true });
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          aria-label={unread > 0 ? `Mở trò chuyện, ${unread} tin chưa đọc` : 'Mở trò chuyện'}
          aria-expanded="false"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h16v11H9l-5 4z" />
          </svg>
          <span className="vv-chat-peek">
            {latest ? (
              <>
                <strong>{latest.from === me?.uid ? 'Bạn' : latest.name || FALLBACK_NAME}:</strong> {latest.text}
              </>
            ) : (
              <>Trò chuyện · {regionLabel || 'Vùng'} <kbd>Enter</kbd></>
            )}
          </span>
          {unread > 0 && <span className="vv-chat-badge" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
        </button>
      </section>
    );
  }

  const showConvList = view.tab === 'friends' && !view.dmWith;

  return (
    <section
      className="vv-chat is-open"
      aria-label="Trò chuyện"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          collapse();
        }
      }}
    >
      <header className="vv-chat-head">
        <div className="vv-chat-tabs" role="tablist" aria-label="Kênh trò chuyện">
          <button
            type="button"
            role="tab"
            aria-selected={view.tab === 'region'}
            className={`vv-chat-tab${view.tab === 'region' ? ' is-active' : ''}`}
            onClick={() => dispatch({ type: 'tab', tab: 'region' })}
          >
            <span className="vv-chat-tab-label">Vùng · {regionLabel || ''}</span>
            {view.unread[`region:${regionId}`] > 0 && view.tab !== 'region' && (
              <span className="vv-chat-badge">{view.unread[`region:${regionId}`]}</span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view.tab === 'friends'}
            className={`vv-chat-tab${view.tab === 'friends' ? ' is-active' : ''}`}
            onClick={() => dispatch({ type: 'tab', tab: 'friends' })}
          >
            Bạn bè
            {conversations.some((c) => c.unread) && <span className="vv-chat-dot" aria-label="có tin mới" />}
          </button>
          {teamId && (
            <button
              type="button"
              role="tab"
              aria-selected={view.tab === 'team'}
              className={`vv-chat-tab${view.tab === 'team' ? ' is-active' : ''}`}
              onClick={() => dispatch({ type: 'tab', tab: 'team' })}
            >
              Đội
              {view.unread[`team:${teamId}`] > 0 && view.tab !== 'team' && (
                <span className="vv-chat-badge">{view.unread[`team:${teamId}`]}</span>
              )}
            </button>
          )}
        </div>
        <button type="button" className="vv-chat-close" onClick={collapse} aria-label="Thu gọn trò chuyện" title="Thu gọn (Esc)">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </header>

      {view.tab === 'friends' && view.dmWith && (
        <div className="vv-chat-dmbar">
          <button type="button" onClick={() => dispatch({ type: 'closeDm' })} aria-label="Về danh sách hội thoại">←</button>
          <strong>{dmName}</strong>
        </div>
      )}

      {showConvList ? (
        <ul className="vv-chat-convs">
          {conversations.length === 0 && (
            <li className="vv-chat-empty">Chưa có hội thoại. Mở Bạn bè rồi bấm tên một người bạn để nhắn riêng.</li>
          )}
          {conversations.map((c) => (
            <li key={c.uid}>
              <button type="button" className={c.unread ? 'is-unread' : ''} onClick={() => dispatch({ type: 'openDm', uid: c.uid })}>
                <strong>{names[c.uid] || FALLBACK_NAME}</strong>
                <span>{c.from === me?.uid ? 'Bạn: ' : ''}{c.last}</span>
              </button>
            </li>
          ))}
          {Object.keys(friends).filter((u) => !conversations.some((c) => c.uid === u)).length > 0 && (
            <li className="vv-chat-hint">Mở bảng Bạn bè để bắt đầu nhắn với bạn mới.</li>
          )}
        </ul>
      ) : (
        <ol className="vv-chat-list" ref={listRef} aria-live="polite">
          {view.tab === 'region' && arrival?.regionId === regionId && (
            <li className="vv-chat-system">{arrival.text}</li>
          )}
          {messages.length === 0 && <li className="vv-chat-empty">Chưa có tin nhắn. Hãy chào mọi người!</li>}
          {messages.map((m) => {
            const mine = m.from === me?.uid;
            const name = mine ? 'Bạn' : (view.tab === 'friends' ? dmName : m.name) || FALLBACK_NAME;
            return (
              <li key={m.id} className={`vv-chat-msg${mine ? ' is-mine' : ''}`}>
                <span className="vv-chat-meta">
                  {mine ? (
                    <span className="vv-chat-name">{name}</span>
                  ) : (
                    <button
                      type="button"
                      className="vv-chat-name"
                      aria-haspopup="menu"
                      aria-expanded={menuFor === m.id}
                      onClick={() => setMenuFor(menuFor === m.id ? null : m.id)}
                    >
                      {name}
                    </button>
                  )}
                  <time>{hhmm(m.at)}</time>
                </span>
                <span className="vv-chat-text">{m.text}</span>
                {menuFor === m.id && !mine && (
                  <SenderMenu
                    msg={m}
                    channel={channel}
                    isFriend={Boolean(friends[m.from])}
                    onReport={report}
                    onBlock={block}
                    onAddFriend={addFriend}
                    onClose={() => setMenuFor(null)}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {canType && (
        <form
          className="vv-chat-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await send(draft);
            if (ok) dispatch({ type: 'draft', channel, text: '' });
          }}
        >
          <label className="vv-chat-sr" htmlFor="vv-chat-input">Nội dung tin nhắn</label>
          <input
            id="vv-chat-input"
            ref={inputRef}
            type="text"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={240}
            placeholder={view.tab === 'region' ? `Nhắn cả ${regionLabel || 'vùng'}…`
              : view.tab === 'team' ? 'Nhắn cả đội…' : `Nhắn ${dmName}…`}
            value={draft}
            onChange={(e) => dispatch({ type: 'draft', channel, text: e.target.value })}
          />
          <button type="submit" className="vv-chat-send" disabled={!draft.trim()}>Gửi</button>
        </form>
      )}
      <p className="vv-chat-error" role="status">{errorText(error)}</p>
    </section>
  );
}
