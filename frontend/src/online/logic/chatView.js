// Trạng thái giao diện chat (docs/specs/T31.md mục 2). Logic thuần, reducer bất biến.
// Ngoài các trường trong spec, state giữ thêm `latestAt` (kênh → `at` tin mới nhất đã thấy qua 'messages')
// để khi xóa unread lúc chuyển kênh/mở panel thì lần nhận lại không đếm trùng.

const BUBBLE_WINDOW_MS = 6000;
const BUBBLE_MAX = 60;

/** @returns {ChatViewState} */
export function initialChatView(regionId) {
  return {
    tab: 'region',
    regionId: regionId || '',
    dmWith: null,
    teamId: null, // T33 · đội hiện tại (kênh 'team:<teamId>')
    open: false,
    unread: {},
    drafts: {},
    lastSeenAt: {},
    latestAt: {},
  };
}

/** Kênh đang hiển thị: 'region:<id>' | 'dm:<uid>' | null. */
export function activeChannel(state) {
  if (!state) return null;
  if (state.tab === 'region') return state.regionId ? `region:${state.regionId}` : null;
  if (state.tab === 'friends') return state.dmWith ? `dm:${state.dmWith}` : null;
  if (state.tab === 'team') return state.teamId ? `team:${state.teamId}` : null;
  return null;
}

/** Tổng chưa đọc cho badge. */
export function totalUnread(state) {
  let n = 0;
  for (const v of Object.values(state?.unread || {})) n += Number(v) || 0;
  return n;
}

/** Đánh dấu đã xem kênh `ch`: unread = 0, lastSeenAt = tin mới nhất đã biết. */
function markSeen(state, ch) {
  if (!ch) return state;
  const unread = { ...state.unread };
  delete unread[ch];
  const latest = state.latestAt?.[ch];
  const lastSeenAt = typeof latest === 'number' && latest > (state.lastSeenAt[ch] ?? -Infinity)
    ? { ...state.lastSeenAt, [ch]: latest }
    : state.lastSeenAt;
  return { ...state, unread, lastSeenAt };
}

/** @returns {ChatViewState} mới (bất biến) */
export function chatViewReducer(state, action) {
  if (!state || !action) return state;
  switch (action.type) {
    case 'region': {
      if (!action.regionId || action.regionId === state.regionId) return state;
      const next = { ...state, regionId: action.regionId };
      return next.tab === 'region' ? markSeen(next, activeChannel(next)) : next;
    }
    case 'tab': {
      if (!['region', 'friends', 'team'].includes(action.tab)) return state;
      const next = { ...state, tab: action.tab };
      return next.open ? markSeen(next, activeChannel(next)) : next;
    }
    case 'openDm': {
      const next = { ...state, tab: 'friends', dmWith: action.uid || null };
      return markSeen(next, activeChannel(next));
    }
    case 'closeDm':
      return { ...state, dmWith: null };
    case 'team': {
      // T33: vào/rời đội. Rời đội khi đang ở tab Đội → về tab Vùng.
      const teamId = action.teamId || null;
      if (teamId === (state.teamId ?? null)) return state;
      const next = { ...state, teamId };
      if (state.teamId) {
        // Dọn số chưa đọc/mốc của kênh đội cũ — tab Đội cũ không còn mở lại được.
        const oldCh = `team:${state.teamId}`;
        next.unread = { ...state.unread };
        delete next.unread[oldCh];
        if (state.lastSeenAt && oldCh in state.lastSeenAt) {
          next.lastSeenAt = { ...state.lastSeenAt };
          delete next.lastSeenAt[oldCh];
        }
        if (state.latestAt && oldCh in state.latestAt) {
          next.latestAt = { ...state.latestAt };
          delete next.latestAt[oldCh];
        }
      }
      if (!teamId && next.tab === 'team') next.tab = 'region';
      return next.open ? markSeen(next, activeChannel(next)) : next;
    }
    case 'open': {
      const next = { ...state, open: Boolean(action.open) };
      return next.open ? markSeen(next, activeChannel(next)) : next;
    }
    case 'messages': {
      const ch = action.channel;
      if (!ch) return state;
      const list = Array.isArray(action.messages) ? action.messages : [];
      let newest = state.latestAt[ch] ?? -Infinity;
      for (const m of list) if (m && typeof m.at === 'number' && m.at > newest) newest = m.at;
      const latestAt = Number.isFinite(newest) ? { ...state.latestAt, [ch]: newest } : state.latestAt;
      if (state.open && activeChannel(state) === ch) {
        const unread = { ...state.unread };
        delete unread[ch];
        const lastSeenAt = Number.isFinite(newest) ? { ...state.lastSeenAt, [ch]: newest } : state.lastSeenAt;
        return { ...state, unread, lastSeenAt, latestAt };
      }
      const seen = state.lastSeenAt[ch] ?? -Infinity;
      let count = 0;
      for (const m of list) {
        if (m && m.from !== action.me && typeof m.at === 'number' && m.at > seen) count += 1;
      }
      const unread = { ...state.unread };
      if (count) unread[ch] = count;
      else delete unread[ch];
      return { ...state, unread, latestAt };
    }
    case 'draft': {
      if (!action.channel) return state;
      return { ...state, drafts: { ...state.drafts, [action.channel]: String(action.text ?? '') } };
    }
    default:
      return state;
  }
}

/**
 * Bong bóng: tin trong `windowMs` gần nhất, mỗi uid giữ tin mới nhất, cắt 60 ký tự + '…'.
 * @returns {Record<string,{text:string, at:number}>}
 */
export function bubblesFrom(messages, now, windowMs = BUBBLE_WINDOW_MS) {
  const out = {};
  const from = now - windowMs;
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || typeof m.at !== 'number' || typeof m.text !== 'string' || !m.from) continue;
    if (m.at < from || m.at > now + 1000) continue;
    const prev = out[m.from];
    if (prev && prev.at >= m.at) continue;
    const text = m.text.length > BUBBLE_MAX ? `${m.text.slice(0, BUBBLE_MAX - 1)}…` : m.text;
    out[m.from] = { text, at: m.at };
  }
  return out;
}
