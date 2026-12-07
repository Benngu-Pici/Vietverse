// Gom các service online (docs/specs/T19.md mục 2 "transport/index.js").
// Import được bằng Node: firebase chỉ được nạp động trong createFirebaseOnline().
import { DEFAULT_ONLINE_CONFIG, paths } from '../config.js';
import { createProfileService } from './profileService.js';
import { createPresenceService } from './presenceService.js';
import { createFriendsService } from './friendsService.js';
import { createChatService } from './chatService.js';
import { createRoomService } from './roomService.js';
import { createHybridRoomService, normalizeColyseusEndpoints } from './colyseusRoomService.js';
import { createTeamService } from './teamService.js';
import { createCoopService } from './coopService.js';
import { createMatchService } from './matchService.js';

/**
 * @param {{ store: OnlineStore, config?: Partial<OnlineConfig>, colyseusUrl?: string|null, colyseusDeps?: object }} deps
 * @returns {Online}
 */
export function createOnline({ store, config, colyseusUrl = null, colyseusDeps = null } = {}) {
  if (!store) throw new Error('missing_store');
  const cfg = { ...DEFAULT_ONLINE_CONFIG, ...(config || {}) };
  const presence = createPresenceService(store, cfg);
  const rooms = normalizeColyseusEndpoints(colyseusUrl)
    ? createHybridRoomService(store, cfg, { presence, colyseusUrl, ...(colyseusDeps || {}) })
    : createRoomService(store, cfg, { presence });
  return {
    store,
    config: cfg,
    profile: createProfileService(store, cfg),
    presence,
    friends: createFriendsService(store, cfg),
    chat: createChatService(store, cfg),
    rooms,
    teams: createTeamService(store, cfg),
    coop: createCoopService(store, cfg),
    // T25 · khung minigame (plugin quiz truyền từ UI qua runHostDuties, không import bộ bài ở đây)
    matches: createMatchService(store, cfg),
  };
}

/** Chỉ nhận khóa đã biết, đúng kiểu, từ online/config trên máy chủ. */
function pickRemoteConfig(remote) {
  const out = {};
  if (!remote || typeof remote !== 'object') return out;
  for (const [k, def] of Object.entries(DEFAULT_ONLINE_CONFIG)) {
    if (typeof remote[k] === typeof def) out[k] = remote[k];
  }
  return out;
}

/** Xác định URL Colyseus từ query ?colyseus=..., biến môi trường VITE_COLYSEUS_URL hoặc online/config. */
export function resolveColyseusUrl(remote = null) {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get('colyseus');
    if (paramUrl === '0' || paramUrl === 'off' || paramUrl === 'false') return null;
    if (paramUrl) return paramUrl;
    // Giữ emulator kiểm thử cô lập trên Firebase RTDB trừ khi chỉ định ?colyseus=...
    if (params.has('debug') && params.has('emulator')) return null;
  }
  const envUrl = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_COLYSEUS_URL : '';
  if (envUrl && String(envUrl).trim()) return String(envUrl).trim();
  if (remote && typeof remote.colyseusUrl === 'string' && remote.colyseusUrl.trim()) {
    return remote.colyseusUrl.trim();
  }
  return null;
}

/** Khởi tạo bản thật (import động firebase). Dùng ở GameRoute/ProfilePage. */
export async function createFirebaseOnline() {
  const [{ rtdb, auth }, { createFirebaseStore }] = await Promise.all([
    import('../../config/firebase.js'),
    import('../store/firebaseStore.js'),
  ]);
  const store = createFirebaseStore({ rtdb, auth });
  let remote = null;
  try {
    remote = await store.get(paths.config());
  } catch {
    remote = null; // không đọc được config → dùng mặc định
  }
  const colyseusUrl = resolveColyseusUrl(remote);
  return createOnline({ store, config: pickRemoteConfig(remote), colyseusUrl });
}
