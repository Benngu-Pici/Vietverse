// Gom các service online (docs/specs/T19.md mục 2 "transport/index.js").
// Import được bằng Node: firebase chỉ được nạp động trong createFirebaseOnline().
import { DEFAULT_ONLINE_CONFIG, paths } from '../config.js';
import { createProfileService } from './profileService.js';
import { createPresenceService } from './presenceService.js';
import { createFriendsService } from './friendsService.js';

/**
 * @param {{ store: OnlineStore, config?: Partial<OnlineConfig> }} deps
 * @returns {Online}
 */
export function createOnline({ store, config } = {}) {
  if (!store) throw new Error('missing_store');
  const cfg = { ...DEFAULT_ONLINE_CONFIG, ...(config || {}) };
  return {
    store,
    config: cfg,
    profile: createProfileService(store, cfg),
    presence: createPresenceService(store, cfg),
    friends: createFriendsService(store, cfg),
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
  return createOnline({ store, config: pickRemoteConfig(remote) });
}
