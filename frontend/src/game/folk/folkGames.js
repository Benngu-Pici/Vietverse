// Sảnh Hội Làng: danh mục 4 trò chơi dân gian, bố cục sảnh và bộ đếm "đứng 5 giây để truyền tống". Logic thuần.
//
// Sảnh là một cảnh riêng nhưng vẫn dùng chung phòng khám phá online. Tọa độ đồng bộ của sảnh nằm ở góc biển
// (|x|,|z| ≤ 80 theo WORLD_LIMIT/rules) cách mọi đảo > 45 m, nên người ở đảo không thấy người ở sảnh và ngược lại.

export const LOBBY = Object.freeze({ x: 70, z: 70, radius: 8.6 });

/** Thời gian đứng trên bệ để truyền tống (ms). */
export const PORTAL_DWELL_MS = 5000;
/** Bán kính bệ (m, tính theo tâm nhân vật). */
export const PAD_RADIUS = 1.15;

/** Điểm xuất hiện trong sảnh (tọa độ cục bộ quanh tâm sảnh). */
export const LOBBY_SPAWN = Object.freeze({ x: 0, z: 6.2, facing: Math.PI });

/** Vật cản tròn trong sảnh (cục bộ): gốc đa giữa sân, giếng làng. */
export const LOBBY_OBSTACLES = Object.freeze([
  Object.freeze({ id: 'cay-da', x: 0, z: -0.6, r: 1.35 }),
  Object.freeze({ id: 'gieng', x: -6.4, z: 0.9, r: 0.75 }),
  Object.freeze({ id: 'trong', x: 6.4, z: 0.9, r: 0.7 }),
]);

export const FOLK_GAMES = Object.freeze([
  Object.freeze({
    id: 'o-an-quan',
    title: 'Ô Ăn Quan',
    tagline: 'Rải sỏi, tính nước, ăn quan',
    color: '#9c7a3c',
    pad: Object.freeze({ x: -4.6, z: -4.4 }),
    players: '2 người · bạn đấu với Bà Tư',
    howTo: [
      'Bàn có 10 ô dân (mỗi ô 5 sỏi) và 2 ô quan ở hai đầu, mỗi quan tính 10 điểm.',
      'Đến lượt, chọn một ô dân phía mình rồi chọn hướng rải: rải lần lượt mỗi ô một viên.',
      'Rải hết mà ô kế tiếp còn sỏi thì bốc lên rải tiếp; gặp một ô trống rồi đến ô có sỏi thì được ăn ô đó.',
      'Gặp ô quan hoặc hai ô trống liền nhau thì mất lượt. Hết quan hai bên thì tàn cuộc, ai nhiều điểm hơn thắng.',
    ],
  }),
  Object.freeze({
    id: 'danh-khang',
    title: 'Đánh Khăng',
    tagline: 'Hất khăng lên, đánh thật xa',
    color: '#235c47',
    pad: Object.freeze({ x: 4.6, z: -4.4 }),
    players: '3 lượt · so điểm với anh Cả Lộc',
    howTo: [
      'Khăng ngắn đặt ngang miệng lỗ, tay cầm gậy dài.',
      'Bấm lần một để hất khăng bật lên: kim lực càng cao, khăng càng bay cao.',
      'Bấm lần hai khi khăng rơi xuống ngang hông (vùng sáng) để đánh mạnh nhất.',
      'Quãng bay được đo bằng số lần dài gậy. Ba lượt cộng lại, điểm cao hơn thắng.',
    ],
  }),
  Object.freeze({
    id: 'bit-mat',
    title: 'Bịt Mắt Bắt Dê',
    tagline: 'Lắng nghe, phán đoán, chộp lấy',
    color: '#8e191b',
    pad: Object.freeze({ x: -4.6, z: 4.4 }),
    players: '1 người bắt · 4 bạn làm dê',
    howTo: [
      'Bạn bị bịt mắt, chỉ thấy lờ mờ quanh chân. Bốn bạn làm dê chạy quanh sân.',
      'Mỗi bạn có một tiếng riêng: lục lạc, vỗ tay, huýt sáo, kêu be be. Vòng sóng âm hiện ở nơi phát ra tiếng.',
      'Lại gần rồi bấm Chộp để bắt. Bắt được thì phải đoán đúng tên bạn ấy.',
      'Trong 60 giây, bắt và gọi đúng tên 2 bạn là thắng.',
    ],
  }),
  Object.freeze({
    id: 'rong-ran',
    title: 'Rồng Rắn Lên Mây',
    tagline: 'Thầy thuốc bắt khúc đuôi',
    color: '#5b3d5e',
    pad: Object.freeze({ x: 4.6, z: 4.4 }),
    players: 'Bạn làm thầy thuốc · 7 bạn làm rồng rắn',
    howTo: [
      'Cả đoàn nối đuôi nhau, vừa đi vừa đọc đồng dao rồi hỏi thăm thầy thuốc.',
      'Sau màn đối đáp "xin khúc đầu, khúc giữa, khúc đuôi", thầy thuốc được đuổi.',
      'Người đầu dang tay chặn, cả đoàn uốn lượn che khúc đuôi. Không được chạm vào thân rồng.',
      'Chạm được bạn cuối hàng (khăn đỏ) trong 45 giây là thắng.',
    ],
  }),
]);

export const FOLK_GAME_BY_ID = Object.freeze(Object.fromEntries(FOLK_GAMES.map((g) => [g.id, g])));

/** Phần thưởng thắng mỗi trò (nhận tối đa một lần mỗi ngày qua grantOnlineReward). */
export const FOLK_REWARD = Object.freeze({ coins: 15, exp: 20 });

/** Mã nhận thưởng một lần mỗi ngày cho mỗi trò. */
export const folkClaimId = (gameId, day) => `folk-${gameId}~${day}`;

/** Bệ (trò chơi) đang đứng ở tọa độ cục bộ (lx, lz), hoặc null. */
export function padAt(lx, lz, radius = PAD_RADIUS) {
  for (const game of FOLK_GAMES) {
    const dx = lx - game.pad.x;
    const dz = lz - game.pad.z;
    if (dx * dx + dz * dz <= radius * radius) return game;
  }
  return null;
}

/** Tọa độ thế giới (đồng bộ online) ↔ cục bộ của sảnh. */
export const lobbyToWorld = (lx, lz) => ({ x: LOBBY.x + lx, z: LOBBY.z + lz });
export const worldToLobby = (x, z) => ({ x: x - LOBBY.x, z: z - LOBBY.z });
export const isInLobby = (x, z) => Math.hypot(x - LOBBY.x, z - LOBBY.z) <= LOBBY.radius + 1.5;

/**
 * Chặn chuyển động trong sảnh: giữ trong sân tròn và đẩy ra khỏi vật cản. Trả về vị trí mới.
 * @param {number} x @param {number} z @param {number} [bodyR]
 */
export function resolveLobbyMove(x, z, bodyR = 0.3) {
  let px = x;
  let pz = z;
  const limit = LOBBY.radius - bodyR;
  const d = Math.hypot(px, pz);
  if (d > limit) {
    px *= limit / d;
    pz *= limit / d;
  }
  for (const o of LOBBY_OBSTACLES) {
    const dx = px - o.x;
    const dz = pz - o.z;
    const min = o.r + bodyR;
    const dd = Math.hypot(dx, dz);
    if (dd < min) {
      if (dd < 1e-6) {
        px = o.x;
        pz = o.z + min;
      } else {
        px = o.x + (dx / dd) * min;
        pz = o.z + (dz / dd) * min;
      }
    }
  }
  return { x: px, z: pz };
}

/**
 * Bộ đếm đứng-yên-trên-bệ. Ra khỏi bệ thì về 0; đủ `dwellMs` thì `ready` = true (một lần cho đến khi reset/ra khỏi bệ).
 * @returns {{ update:(lx:number, lz:number, now:number)=>{ game:object|null, progress:number, ready:boolean, leftMs:number }, reset:()=>void }}
 */
export function createPortalTracker({ dwellMs = PORTAL_DWELL_MS, radius = PAD_RADIUS } = {}) {
  let current = null;
  let since = 0;
  let fired = false;
  return {
    update(lx, lz, now) {
      const game = padAt(lx, lz, radius);
      if (!game) {
        current = null;
        fired = false;
        return { game: null, progress: 0, ready: false, leftMs: dwellMs };
      }
      if (!current || current.id !== game.id) {
        current = game;
        since = now;
        fired = false;
      }
      const elapsed = Math.max(0, now - since);
      const progress = Math.min(1, elapsed / dwellMs);
      const ready = progress >= 1 && !fired;
      if (ready) fired = true;
      return { game, progress, ready, leftMs: Math.max(0, dwellMs - elapsed) };
    },
    reset() {
      current = null;
      since = 0;
      fired = false;
    },
  };
}

// ---- Kỷ lục cục bộ ----------------------------------------------------------------------------------------
export const FOLK_RECORDS_KEY = 'vietverse.folk.records';

export function readFolkRecords(storage = typeof localStorage === 'undefined' ? null : localStorage) {
  try {
    const raw = storage?.getItem(FOLK_RECORDS_KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** Ghi một ván: tăng số ván/số thắng, giữ điểm cao nhất. Trả về bản ghi mới của trò đó. */
export function recordFolkResult(gameId, { win = false, score = 0 } = {}, storage = typeof localStorage === 'undefined' ? null : localStorage) {
  const all = readFolkRecords(storage);
  const prev = all[gameId] && typeof all[gameId] === 'object' ? all[gameId] : {};
  const next = {
    played: (Number(prev.played) || 0) + 1,
    wins: (Number(prev.wins) || 0) + (win ? 1 : 0),
    best: Math.max(Number(prev.best) || 0, Number(score) || 0),
  };
  all[gameId] = next;
  try {
    storage?.setItem(FOLK_RECORDS_KEY, JSON.stringify(all));
  } catch {
    // bộ nhớ bị chặn: chỉ giữ trong phiên
  }
  return next;
}
