// Nhãn tên + bong bóng chat của người chơi khác (docs/specs/T32.md mục 5). DOM ngoài Canvas.
// Một vòng requestAnimationFrame đọc labelsRef và đặt transform trực tiếp — không setState mỗi khung.
import { useEffect, useRef, useState } from 'react';
import { REPORT_REASONS } from '../../online/config.js';

export const LABEL_SLOTS = 7;

/** Tạo mảng nhãn tái sử dụng cho RemotePlayers ghi vào. */
export function createLabelSlots() {
  return Array.from({ length: LABEL_SLOTS }, () => ({
    uid: '', name: '', isBot: false, sx: 0, sy: 0, visible: false, bubble: null,
  }));
}

const REASON_LABELS = {
  spam: 'Làm phiền, spam',
  harass: 'Quấy rối',
  inappropriate: 'Nội dung không phù hợp',
  other: 'Lý do khác',
};

export default function RemoteLabels({ labelsRef, online = null, roomId = null }) {
  const rootRefs = useRef([]);
  const nameRefs = useRef([]);
  const bubbleRefs = useRef([]);
  const shown = useRef(Array.from({ length: LABEL_SLOTS }, () => ({ uid: '', name: '', bubble: null, vis: false, bot: false })));
  const [menu, setMenu] = useState(null); // { uid, name, x, y, mode, note }

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const labels = labelsRef?.current;
      for (let i = 0; i < LABEL_SLOTS; i += 1) {
        const el = rootRefs.current[i];
        if (!el) continue;
        const l = labels?.[i];
        const prev = shown.current[i];
        const vis = Boolean(l && l.visible);
        if (vis !== prev.vis) {
          el.style.display = vis ? '' : 'none';
          prev.vis = vis;
        }
        if (!vis) continue;
        el.style.transform = `translate3d(${Math.round(l.sx)}px, ${Math.round(l.sy)}px, 0) translate(-50%, -100%)`;
        if (prev.name !== l.name) {
          nameRefs.current[i].textContent = l.name;
          prev.name = l.name;
        }
        if (prev.uid !== l.uid || prev.bot !== l.isBot) {
          prev.uid = l.uid;
          prev.bot = l.isBot;
          el.dataset.uid = l.uid;
          nameRefs.current[i].disabled = l.isBot || !online;
          el.classList.toggle('is-bot', l.isBot);
        }
        if (prev.bubble !== l.bubble) {
          const b = bubbleRefs.current[i];
          b.textContent = l.bubble || '';
          b.style.display = l.bubble ? '' : 'none';
          prev.bubble = l.bubble;
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [labelsRef, online]);

  // Esc đóng menu.
  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenu(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  const openMenu = (i) => {
    const l = labelsRef?.current?.[i];
    if (!l || l.isBot || !online || !l.uid) return;
    setMenu({ uid: l.uid, name: l.name, x: l.sx, y: l.sy, mode: 'menu', note: '' });
  };

  const run = async (fn, okText) => {
    try {
      const res = await fn();
      setMenu((m) => (m ? { ...m, mode: 'done', note: typeof okText === 'function' ? okText(res) : okText } : m));
    } catch (err) {
      const code = err?.message || 'error';
      const text = code === 'already_friends' ? 'Hai bạn đã là bạn bè'
        : code === 'blocked' ? 'Không thể kết bạn với người này'
          : 'Chưa thực hiện được, hãy thử lại';
      setMenu((m) => (m ? { ...m, mode: 'done', note: text } : m));
    }
  };

  return (
    <div className="harbor-remote-labels" aria-hidden={menu ? undefined : 'true'}>
      {Array.from({ length: LABEL_SLOTS }, (_, i) => (
        <div
          key={i}
          ref={(el) => { rootRefs.current[i] = el; }}
          className="harbor-remote-label"
          style={{ display: 'none' }}
        >
          <p ref={(el) => { bubbleRefs.current[i] = el; }} className="harbor-remote-bubble" style={{ display: 'none' }} />
          <button
            ref={(el) => { nameRefs.current[i] = el; }}
            type="button"
            className="harbor-remote-name"
            tabIndex={-1}
            onClick={() => openMenu(i)}
          />
        </div>
      ))}

      {menu && (
        <div
          className="harbor-remote-menu"
          role="menu"
          aria-label={`Tùy chọn với ${menu.name}`}
          style={{ left: `${Math.round(menu.x)}px`, top: `${Math.round(menu.y)}px` }}
        >
          <strong>{menu.name}</strong>
          {menu.mode === 'menu' && (
            <>
              <button type="button" role="menuitem" autoFocus
                onClick={() => run(() => online.friends.send(menu.uid), (r) => (r === 'accepted' ? 'Hai bạn đã là bạn bè' : 'Đã gửi lời mời kết bạn'))}>
                Kết bạn
              </button>
              <button type="button" role="menuitem" className="is-danger"
                onClick={() => run(() => online.friends.block(menu.uid), 'Đã chặn người này')}>
                Chặn
              </button>
              <button type="button" role="menuitem" onClick={() => setMenu({ ...menu, mode: 'report' })}>Báo cáo</button>
              <button type="button" role="menuitem" onClick={() => setMenu(null)}>Đóng</button>
            </>
          )}
          {menu.mode === 'report' && (
            <>
              <span>Lý do báo cáo</span>
              {REPORT_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  role="menuitem"
                  onClick={() => run(() => online.chat.report({
                    target: menu.uid, channel: `room:${roomId || ''}`, messageId: '', text: '', reason,
                  }), 'Đã gửi báo cáo. Cảm ơn bạn!')}
                >
                  {REASON_LABELS[reason] || reason}
                </button>
              ))}
              <button type="button" role="menuitem" onClick={() => setMenu(null)}>Hủy</button>
            </>
          )}
          {menu.mode === 'done' && (
            <>
              <span role="status">{menu.note}</span>
              <button type="button" autoFocus onClick={() => setMenu(null)}>Đóng</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
