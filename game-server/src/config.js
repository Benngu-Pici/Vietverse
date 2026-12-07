// Cấu hình dùng chung cho Vietverse Colyseus game-server (khớp frontend/src/online/config.js).

export const ROOM_NAME = 'explore';
export const ROOM_PREFIX = 'kp-';
export const ROOM_KEY_RE = /^kp-([1-9]|1[0-9]|20)$/;
export const MAX_ROOMS_CAP = 20;
export const ROOM_SEATS_MAX = 8;
export const WORLD_LIMIT = 80;
export const NAME_MAX = 24;
export const COLOR_MAX = 16;
export const DEFAULT_PATCH_RATE_MS = 66; // ~15 Hz đồng bộ delta mượt hơn RTDB 4 Hz

export const DEFAULT_FIREBASE_PROJECTS = ['vietverse-benvansac-demo', 'vvss-b7a49'];

export function readServerEnv(env = process.env) {
  const port = Number(env.PORT) || 2567;
  const maxRooms = clampInt(env.MAX_ROOMS, 1, MAX_ROOMS_CAP, 10);
  const maxRoomSize = clampInt(env.MAX_ROOM_SIZE, 1, ROOM_SEATS_MAX, ROOM_SEATS_MAX);
  const patchRateMs = clampInt(env.PATCH_RATE_MS, 33, 250, DEFAULT_PATCH_RATE_MS);

  const rawProjects = String(env.FIREBASE_PROJECT_IDS || env.FIREBASE_PROJECT_ID || '').trim();
  const firebaseProjectIds = rawProjects
    ? rawProjects.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_FIREBASE_PROJECTS;

  const rawOrigins = String(env.CORS_ORIGINS || '*').trim();
  const corsOrigins = rawOrigins === '*'
    ? '*'
    : rawOrigins.split(',').map((s) => s.trim()).filter(Boolean);

  // Chỉ bật cho kiểm thử cục bộ (node --test / emulator), KHÔNG bật trên Render production.
  const allowDevAuth = env.ALLOW_DEV_AUTH === '1' || env.ALLOW_DEV_AUTH === 'true';

  return {
    port,
    maxRooms,
    maxRoomSize,
    patchRateMs,
    firebaseProjectIds,
    corsOrigins,
    allowDevAuth,
  };
}

export function clampInt(value, lo, hi, fallback) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}
