// Gộp hiện diện nhiều tab + cổng bật online (docs/specs/T29.md mục 3). Logic thuần.

export const PRESENCE = { OFFLINE: 'offline', ONLINE: 'online', PLAYING: 'playing' };

const LABELS = {
  [PRESENCE.OFFLINE]: 'Ngoại tuyến',
  [PRESENCE.ONLINE]: 'Trực tuyến',
  [PRESENCE.PLAYING]: 'Đang ở Bến',
};

/**
 * @param {Record<string,{at:number, playing:boolean, roomId?:string}>|null} connections
 * @returns {{ status:'offline'|'online'|'playing', tabs:number, roomId:string|null }}
 */
export function summarizePresence(connections) {
  const list = connections && typeof connections === 'object'
    ? Object.values(connections).filter((c) => c && typeof c === 'object')
    : [];
  if (!list.length) return { status: PRESENCE.OFFLINE, tabs: 0, roomId: null };
  const playing = list.filter((c) => c.playing === true);
  if (!playing.length) return { status: PRESENCE.ONLINE, tabs: list.length, roomId: null };
  let best = null;
  for (const c of playing) {
    if (typeof c.roomId !== 'string' || !c.roomId) continue;
    const at = typeof c.at === 'number' ? c.at : -Infinity;
    if (!best || at > best.at) best = { at, roomId: c.roomId };
  }
  return { status: PRESENCE.PLAYING, tabs: list.length, roomId: best ? best.roomId : null };
}

function hasOfflineParam(search) {
  if (!search) return false;
  try {
    return new URLSearchParams(String(search)).has('offline');
  } catch {
    return /(?:^|[?&])offline(?:[=&]|$)/.test(String(search));
  }
}

/**
 * Cổng bật online. Thứ tự: guest → '?offline' → stored === '0' → config.enabled === false.
 * @param {{ uid:string|null, search:string, stored:string|null, config:{enabled:boolean}|null }} p
 * @returns {{ allowed:boolean, reason:'guest'|'offline_param'|'user_off'|'kill_switch'|null }}
 */
export function onlineGate({ uid, search, stored, config } = {}) {
  if (!uid) return { allowed: false, reason: 'guest' };
  if (hasOfflineParam(search)) return { allowed: false, reason: 'offline_param' };
  if (stored === '0') return { allowed: false, reason: 'user_off' };
  if (config && config.enabled === false) return { allowed: false, reason: 'kill_switch' };
  return { allowed: true, reason: null };
}

/** Nhãn tiếng Việt cho trạng thái hiện diện. */
export function presenceLabel(status) {
  return LABELS[status] || LABELS[PRESENCE.OFFLINE];
}
