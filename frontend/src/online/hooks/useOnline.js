// Khởi động online cho một trang (docs/specs/T29.md mục 5).
// Chỉ import động transport + firebase khi cổng cho phép → khách / ?offline không tải gì thêm.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ONLINE_ENABLED_KEY } from '../config.js';
import { onlineGate } from '../logic/presence.js';
import { registerOnlineShutdown } from '../shutdown.js';

function readStored() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(ONLINE_ENABLED_KEY);
  } catch {
    return null;
  }
}

function lookSignature(look) {
  if (!look || typeof look !== 'object') return '';
  try {
    return JSON.stringify(Object.keys(look).sort().map((k) => [k, look[k]]));
  } catch {
    return '';
  }
}

const OFF = { online: null, status: 'off', reason: null };

/**
 * @param {{ uid:string|null, name:string, color?:string, look?:object, playing:boolean }} me
 * @returns {{ online: Online|null, status:'off'|'connecting'|'ready'|'error', reason:string|null,
 *             enabled:boolean, setEnabled:(on:boolean)=>void }}
 */
export function useOnline(me) {
  const { uid = null, name = '', color, look, playing = false } = me || {};
  const [enabled, setEnabledState] = useState(() => readStored() !== '0');
  const [state, setState] = useState(OFF);
  const meRef = useRef(me);
  meRef.current = me;

  useEffect(() => {
    const search = typeof window === 'undefined' ? '' : window.location.search;
    // `enabled` đã đọc từ localStorage và được setEnabled ghi lại; dùng nó để vẫn tắt được khi storage bị chặn.
    const stored = enabled ? readStored() ?? '1' : '0';
    const pre = onlineGate({ uid, search, stored, config: null });
    if (!pre.allowed) {
      setState({ ...OFF, reason: pre.reason });
      return undefined;
    }

    let cancelled = false;
    let done = false;
    let online = null;
    let stop = null;
    let tornDown = false;
    let unregister = null;
    const teardown = () => {
      if (tornDown) return Promise.resolve();
      tornDown = true;
      unregister?.();
      unregister = null;
      const s = stop;
      const o = online;
      stop = null;
      return Promise.resolve()
        .then(() => s?.())
        .catch(() => {})
        .finally(() => { try { o?.store?.dispose?.(); } catch { /* bỏ qua */ } });
    };

    setState({ online: null, status: 'connecting', reason: null });
    (async () => {
      try {
        const mod = await import('../transport/index.js');
        if (cancelled) return;
        online = await mod.createFirebaseOnline();
        if (cancelled) return teardown();
        if (online.store.uid() !== uid) throw new Error('uid_mismatch');
        const gate = onlineGate({ uid, search, stored, config: online.config });
        if (!gate.allowed) {
          teardown();
          setState({ ...OFF, reason: gate.reason });
          return undefined;
        }
        const m = meRef.current || {};
        await online.profile.ensureProfile({ name: m.name, color: m.color, look: m.look });
        if (cancelled) return teardown();
        stop = await online.presence.start({ playing: Boolean(m.playing) });
        if (cancelled) return teardown();
        done = true;
        // Đăng xuất gọi shutdownOnline() trước signOut → dừng presence khi auth còn hợp lệ.
        unregister = registerOnlineShutdown(teardown);
        setState({ online, status: 'ready', reason: null });
      } catch (err) {
        console.warn('[Vietverse online] Chuyển sang chơi một mình:', err?.message || err);
        teardown();
        if (!cancelled) setState({ online: null, status: 'error', reason: err?.message || 'error' });
      }
      return undefined;
    })();

    return () => {
      cancelled = true;
      // Nếu còn đang khởi tạo, luồng async tự dọn ở điểm kiểm tra kế tiếp (kể cả stop() của presence).
      if (done) teardown();
    };
  }, [uid, enabled]);

  // Đồng bộ tên / avatar khi đổi (ensureProfile không ghi nếu giống hệt).
  const lookSig = lookSignature(look);
  const readyOnline = state.status === 'ready' ? state.online : null;
  useEffect(() => {
    if (!readyOnline) return;
    const m = meRef.current || {};
    readyOnline.profile.ensureProfile({ name: m.name, color: m.color, look: m.look }).catch(() => {});
  }, [readyOnline, name, color, lookSig]);

  // Đổi trạng thái "đang chơi" của tab hiện tại.
  useEffect(() => {
    if (!readyOnline) return;
    readyOnline.presence.setActivity({ playing: Boolean(playing) }).catch(() => {});
  }, [readyOnline, playing]);

  const setEnabled = useCallback((on) => {
    try {
      localStorage.setItem(ONLINE_ENABLED_KEY, on ? '1' : '0');
    } catch {
      // Trình duyệt chặn localStorage: chỉ đổi trong phiên.
    }
    setEnabledState(Boolean(on));
  }, []);

  return { online: state.online, status: state.status, reason: state.reason, enabled, setEnabled };
}
