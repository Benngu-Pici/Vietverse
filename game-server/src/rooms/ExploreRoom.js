// Colyseus Room cho phòng khám phá 3D Vietverse (kp-1..kp-20, tối đa 8 người/phòng).
import { Room, ServerError } from 'colyseus';
import {
  COLOR_MAX,
  DEFAULT_PATCH_RATE_MS,
  NAME_MAX,
  ROOM_KEY_RE,
  ROOM_SEATS_MAX,
  WORLD_LIMIT,
  clampInt,
} from '../config.js';
import { ExploreState, PlayerState } from '../schema.js';

const TAU = Math.PI * 2;
const round2 = (v) => Math.round(v * 100) / 100 + 0;
const clampWorld = (v) => Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, Number(v) || 0));

function normalizeAngle(a) {
  const v = Number(a) || 0;
  let r = (v + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
}

function cleanName(raw, fallback = 'Nhà Khám Phá') {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  return s || fallback;
}

function cleanColor(raw) {
  const s = String(raw ?? '').trim().slice(0, COLOR_MAX);
  return s || 'blue';
}

export class ExploreRoom extends Room {
  onCreate(options = {}) {
    const roomKey = typeof options.roomKey === 'string' && ROOM_KEY_RE.test(options.roomKey)
      ? options.roomKey
      : 'kp-1';

    this.roomKey = roomKey;
    this.maxClients = clampInt(options.maxRoomSize, 1, ROOM_SEATS_MAX, ROOM_SEATS_MAX);
    this.verifyAuth = options.verifyAuth;
    this.autoDispose = true;

    const patchRateMs = clampInt(options.patchRateMs, 33, 250, DEFAULT_PATCH_RATE_MS);
    this.setPatchRate(patchRateMs);

    this.sessionByUid = new Map(); // uid -> client
    this.uidBySession = new Map(); // sessionId -> uid
    this.seats = new Array(this.maxClients).fill(null);

    this.setState(new ExploreState({ roomKey, hostUid: '' }));
    this.setMetadata({ roomKey });

    this.onMessage('pose', (client, payload) => {
      const uid = this.uidBySession.get(client.sessionId);
      if (!uid || !payload || typeof payload !== 'object') return;
      const player = this.state.players.get(uid);
      if (!player) return;

      const seq = Math.max(0, Math.floor(Number(payload.s) || 0));
      if (seq > 0 && seq < player.s) return; // bỏ gói đến trễ

      player.x = round2(clampWorld(payload.x));
      player.z = round2(clampWorld(payload.z));
      player.f = round2(normalizeAngle(payload.f ?? payload.facing));
      player.a = payload.a === 1 || payload.a === true || payload.aboard === true ? 1 : 0;
      player.s = seq || player.s + 1;
      player.at = Date.now();
    });

    this.onMessage('profile', (client, payload) => {
      const uid = this.uidBySession.get(client.sessionId);
      if (!uid || !payload || typeof payload !== 'object') return;
      const player = this.state.players.get(uid);
      if (!player) return;

      if (payload.name !== undefined) player.n = cleanName(payload.name, player.n);
      if (payload.color !== undefined) player.c = cleanColor(payload.color);
      player.at = Date.now();
    });
  }

  async onAuth(client, options = {}) {
    if (typeof this.verifyAuth !== 'function') {
      throw new ServerError(500, 'auth_verifier_not_configured');
    }
    try {
      const auth = await this.verifyAuth(options);
      if (!auth || !auth.uid) {
        throw new Error('invalid_auth');
      }
      return auth;
    } catch (err) {
      throw new ServerError(401, err?.message || 'unauthorized');
    }
  }

  onJoin(client, options = {}, auth = {}) {
    const uid = auth.uid;
    const now = Date.now();

    // Nếu cùng tài khoản mở phiên mới trong cùng phòng → thay thế phiên cũ sạch sẽ.
    let seat = -1;
    const existingClient = this.sessionByUid.get(uid);
    if (existingClient && existingClient.sessionId !== client.sessionId) {
      const prevPlayer = this.state.players.get(uid);
      if (prevPlayer) seat = prevPlayer.seat;
      this.uidBySession.delete(existingClient.sessionId);
      try {
        existingClient.leave(4001, 'replaced');
      } catch {
        // Phiên cũ đã đóng
      }
    }

    if (seat < 0 || seat >= this.maxClients) {
      seat = this.allocateSeat(uid);
    }
    if (seat < 0) {
      throw new ServerError(409, 'room_full');
    }

    this.seats[seat] = uid;
    this.sessionByUid.set(uid, client);
    this.uidBySession.set(client.sessionId, uid);

    const pose = options.pose && typeof options.pose === 'object' ? options.pose : {};
    const prev = this.state.players.get(uid);
    const player = new PlayerState({
      uid,
      seat,
      j: prev ? prev.j : now,
      n: cleanName(options.name || auth.name),
      c: cleanColor(options.color),
      x: round2(clampWorld(pose.x)),
      z: round2(clampWorld(pose.z)),
      f: round2(normalizeAngle(pose.f ?? pose.facing)),
      a: pose.a === 1 || pose.a === true || pose.aboard === true ? 1 : 0,
      s: 0,
      at: now,
    });

    this.state.players.set(uid, player);
    this.recomputeHost();

    client.send('welcome', {
      uid,
      roomId: this.roomKey,
      seat,
      hostUid: this.state.hostUid,
      serverNow: now,
    });
  }

  onLeave(client) {
    const uid = this.uidBySession.get(client.sessionId);
    this.uidBySession.delete(client.sessionId);
    if (!uid) return;

    // Chỉ xóa người chơi nếu client rời đi đúng là phiên hiện hành của uid đó.
    if (this.sessionByUid.get(uid)?.sessionId !== client.sessionId) return;
    this.sessionByUid.delete(uid);

    const player = this.state.players.get(uid);
    if (player && this.seats[player.seat] === uid) {
      this.seats[player.seat] = null;
    }
    this.state.players.delete(uid);
    this.recomputeHost();
  }

  allocateSeat(uid) {
    for (let i = 0; i < this.seats.length; i += 1) {
      if (this.seats[i] === uid) return i;
    }
    for (let i = 0; i < this.seats.length; i += 1) {
      if (this.seats[i] === null) return i;
    }
    return -1;
  }

  recomputeHost() {
    let bestUid = '';
    let bestJ = Infinity;
    this.state.players.forEach((player, uid) => {
      const j = Number.isFinite(player.j) ? player.j : Infinity;
      if (!bestUid || j < bestJ || (j === bestJ && uid < bestUid)) {
        bestUid = uid;
        bestJ = j;
      }
    });
    this.state.hostUid = bestUid;
  }
}
