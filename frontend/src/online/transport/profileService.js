// Hồ sơ công khai + mã bạn (docs/specs/T19.md mục 5.5). Chỉ dùng OnlineStore.
import { PROFILE_SEARCH_LIMIT, paths } from '../config.js';
import { generateFriendCode, normalizeFriendCode } from '../logic/friendCode.js';
import { nameKey, publicAvatar, sanitizeDisplayName } from '../logic/names.js';

export const DEFAULT_DISPLAY_NAME = 'Nhà Khám Phá';
const MAX_CODE_ATTEMPTS = 5;

/** JSON ổn định (khóa sắp xếp) để so sánh avatar. */
function stable(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v !== 'object') return JSON.stringify(v);
  const keys = Object.keys(v).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
}
const avatarSig = (a) => stable({ color: a?.color || 'blue', look: a?.look && Object.keys(a.look).length ? a.look : null });

const toProfile = (uid, value) => (value && typeof value === 'object' ? { ...value, uid } : null);

/** @returns {ProfileService} typedef ở docs/specs/T19.md mục 5.5 */
export function createProfileService(store, config = {}) {
  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw new Error('not_signed_in');
    return uid;
  };

  const getProfile = async (uid) => {
    if (!uid) return null;
    return toProfile(uid, await store.get(paths.profile(uid)));
  };

  const claimCode = async (uid, rand) => {
    for (let i = 0; i < MAX_CODE_ATTEMPTS; i += 1) {
      const code = generateFriendCode(rand);
      const res = await store.transaction(paths.friendCode(code), (current) => {
        if (current === null || current === undefined || current === uid) return uid;
        return undefined; // mã đã có chủ → huỷ
      });
      if (res.committed && res.value === uid) return code;
    }
    throw new Error('friend_code_exhausted');
  };

  const service = {
    async ensureProfile(src = {}, opts = {}) {
      const uid = requireUid();
      const rand = opts.rand || config.rand || Math.random;
      const clean = sanitizeDisplayName(src.name);
      const avatar = publicAvatar({ color: src.color, look: src.look });
      const existing = await getProfile(uid);

      if (!existing) {
        const name = clean.ok ? clean.value : DEFAULT_DISPLAY_NAME;
        const friendCode = await claimCode(uid, rand);
        const ts = store.serverTimestamp();
        await store.set(paths.profile(uid), {
          name,
          nameKey: nameKey(name),
          friendCode,
          avatar: avatar.look ? avatar : { color: avatar.color },
          createdAt: ts,
          updatedAt: ts,
        });
        return getProfile(uid);
      }

      // Trường không truyền (undefined) giữ nguyên giá trị đang có, tránh /game3d và /profile ghi đè lẫn nhau.
      if (src.color === undefined || src.look === undefined) {
        const merged = publicAvatar({
          color: src.color === undefined ? existing.avatar?.color : src.color,
          look: src.look === undefined ? existing.avatar?.look : src.look,
        });
        avatar.color = merged.color;
        avatar.look = merged.look;
      }
      const name = clean.ok ? clean.value : existing.name || DEFAULT_DISPLAY_NAME;
      const nameChanged = name !== existing.name || nameKey(name) !== existing.nameKey;
      const avatarChanged = avatarSig(avatar) !== avatarSig(existing.avatar);
      if (!nameChanged && !avatarChanged) return existing;

      const base = paths.profile(uid);
      const updates = { [`${base}/updatedAt`]: store.serverTimestamp() };
      if (nameChanged) {
        updates[`${base}/name`] = name;
        updates[`${base}/nameKey`] = nameKey(name);
      }
      if (avatarChanged) updates[`${base}/avatar`] = avatar.look ? avatar : { color: avatar.color };
      await store.update(updates);
      return getProfile(uid);
    },

    getProfile,

    subscribeProfile(uid, cb) {
      return store.subscribe(paths.profile(uid), (v) => cb(toProfile(uid, v)));
    },

    async findByCode(codeInput) {
      const code = normalizeFriendCode(codeInput);
      if (!code) return null;
      const owner = await store.get(paths.friendCode(code));
      if (typeof owner !== 'string' || !owner) return null;
      return getProfile(owner);
    },

    async searchByName(query, limit = PROFILE_SEARCH_LIMIT) {
      const k = nameKey(query);
      if (k.length < 2) return [];
      const me = store.uid();
      const max = Math.max(1, Math.floor(Number(limit) || PROFILE_SEARCH_LIMIT));
      const raw = await store.get(paths.profiles(), {
        orderBy: 'nameKey',
        startAt: k,
        endAt: `${k}`,
        limitToFirst: max + 1,
      });
      if (!raw || typeof raw !== 'object') return [];
      return Object.entries(raw)
        .filter(([uid, v]) => uid !== me && v && typeof v === 'object')
        .map(([uid, v]) => toProfile(uid, v))
        .sort((a, b) => (a.nameKey < b.nameKey ? -1 : a.nameKey > b.nameKey ? 1 : 0))
        .slice(0, max);
    },

    async updateName(nameInput) {
      const uid = requireUid();
      const clean = sanitizeDisplayName(nameInput);
      if (!clean.ok) throw new Error('invalid_name');
      const existing = await getProfile(uid);
      if (!existing) return service.ensureProfile({ name: clean.value });
      if (existing.name === clean.value && existing.nameKey === nameKey(clean.value)) return existing;
      const base = paths.profile(uid);
      await store.update({
        [`${base}/name`]: clean.value,
        [`${base}/nameKey`]: nameKey(clean.value),
        [`${base}/updatedAt`]: store.serverTimestamp(),
      });
      return getProfile(uid);
    },
  };
  return service;
}
