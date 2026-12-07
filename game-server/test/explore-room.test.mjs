// Kiểm thử đơn vị & tích hợp thật cho Vietverse Colyseus Game Server + Hybrid Room Service.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { createGameServer } from '../src/server.js';
import { createFirebaseAuthVerifier } from '../src/auth.js';
import { pickExploreRoomKey } from '../src/roomPicker.js';
import { createMemoryBackend } from '../../frontend/src/online/store/memoryStore.js';
import { createHybridRoomService, normalizeColyseusEndpoints } from '../../frontend/src/online/transport/colyseusRoomService.js';
import * as colyseusClient from '../../frontend/node_modules/colyseus.js/build/esm/index.mjs';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(predicate, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return true;
    // eslint-disable-next-line no-await-in-loop
    await wait(25);
  }
  return false;
}

describe('Colyseus · roomPicker & URL normalization', () => {
  test('pickExploreRoomKey ưu tiên phòng đồng đội, sau đó phòng đang có người, cuối cùng phòng trống', () => {
    assert.equal(pickExploreRoomKey([], { maxRooms: 5, maxRoomSize: 8 }), 'kp-1');

    const listings = [
      { metadata: { roomKey: 'kp-1' }, clients: 8, maxClients: 8 },
      { metadata: { roomKey: 'kp-2' }, clients: 3, maxClients: 8 },
      { metadata: { roomKey: 'kp-3' }, clients: 5, maxClients: 8 },
    ];
    // Ưu tiên đồng đội nếu còn chỗ
    assert.equal(pickExploreRoomKey(listings, { preferRoomIds: ['kp-2'], maxRooms: 5, maxRoomSize: 8 }), 'kp-2');
    // Đồng đội ở phòng đầy → tụ vào phòng đông nhất còn chỗ (kp-3)
    assert.equal(pickExploreRoomKey(listings, { preferRoomIds: ['kp-1'], maxRooms: 5, maxRoomSize: 8 }), 'kp-3');
    // Toàn bộ đầy → null
    const full = [
      { metadata: { roomKey: 'kp-1' }, clients: 2, maxClients: 2 },
      { metadata: { roomKey: 'kp-2' }, clients: 2, maxClients: 2 },
    ];
    assert.equal(pickExploreRoomKey(full, { maxRooms: 2, maxRoomSize: 2 }), null);
  });

  test('normalizeColyseusEndpoints chuyển đổi chuẩn http/https/ws/wss', () => {
    assert.deepEqual(normalizeColyseusEndpoints('https://vietverse-colyseus.onrender.com/'), {
      httpUrl: 'https://vietverse-colyseus.onrender.com',
      wsUrl: 'wss://vietverse-colyseus.onrender.com',
    });
    assert.deepEqual(normalizeColyseusEndpoints('ws://127.0.0.1:2567'), {
      httpUrl: 'http://127.0.0.1:2567',
      wsUrl: 'ws://127.0.0.1:2567',
    });
    assert.equal(normalizeColyseusEndpoints(''), null);
    assert.equal(normalizeColyseusEndpoints('not-a-url'), null);
  });
});

describe('Colyseus · Firebase Auth RS256 JWKS verification', () => {
  test('chấp nhận Firebase ID Token hợp lệ và từ chối token sai project hoặc thiếu token', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = await exportJWK(publicKey);
    jwk.kid = 'test-key-1';
    jwk.alg = 'RS256';
    const localJwks = createLocalJWKSet({ keys: [jwk] });

    const verify = createFirebaseAuthVerifier({
      projectIds: ['vietverse-benvansac-demo'],
      jwks: localJwks,
    });

    const validJwt = await new SignJWT({ name: 'Minh Anh' })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key-1' })
      .setIssuer('https://securetoken.google.com/vietverse-benvansac-demo')
      .setAudience('vietverse-benvansac-demo')
      .setSubject('uid_minh_anh')
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(privateKey);

    const auth = await verify({ token: validJwt });
    assert.equal(auth.uid, 'uid_minh_anh');
    assert.equal(auth.projectId, 'vietverse-benvansac-demo');

    // Sai project → từ chối
    const wrongProjectJwt = await new SignJWT({})
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key-1' })
      .setIssuer('https://securetoken.google.com/other-project')
      .setAudience('other-project')
      .setSubject('uid_other')
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(privateKey);

    await assert.rejects(() => verify({ token: wrongProjectJwt }));
    await assert.rejects(() => verify({}), /missing_auth_token/);
  });
});

describe('Colyseus · Tích hợp WebSocket 2 người chơi + fallback Firebase RTDB', () => {
  test('2 client gặp nhau trong kp-1, đồng bộ vị trí, đổi host khi rời phòng, và fallback khi server tắt', async () => {
    const verifyAuth = async ({ token }) => {
      if (token === 'tok-alice') return { uid: 'uidA', name: 'Alice' };
      if (token === 'tok-bob') return { uid: 'uidB', name: 'Bob' };
      throw new Error('invalid_token');
    };

    const server = createGameServer({
      env: { PORT: '0', MAX_ROOMS: '5', MAX_ROOM_SIZE: '8', PATCH_RATE_MS: '40' },
      verifyAuth,
    });
    const { port } = await server.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // 1) /health cho Render & UptimeRobot
      const healthRes = await fetch(`${baseUrl}/health`);
      assert.equal(healthRes.status, 200);
      const health = await healthRes.json();
      assert.equal(health.ok, true);
      assert.equal(health.service, 'vietverse-colyseus');

      // 2) Hai người chơi thật kết nối qua createHybridRoomService
      const backend = createMemoryBackend();
      const storeA = backend.client('uidA');
      const storeB = backend.client('uidB');
      const presenceRoomsA = [];

      const roomsA = createHybridRoomService(storeA, {}, {
        colyseusUrl: baseUrl,
        getIdToken: async () => 'tok-alice',
        colyseusModule: colyseusClient,
        presence: { setActivity: async ({ roomId }) => { presenceRoomsA.push(roomId); } },
      });
      const roomsB = createHybridRoomService(storeB, {}, {
        colyseusUrl: baseUrl,
        getIdToken: async () => 'tok-bob',
        colyseusModule: colyseusClient,
      });

      const eventsA = [];
      const offA = roomsA.watchPlayers((ev) => eventsA.push(ev));

      const joinA = await roomsA.join({
        name: 'Alice',
        color: 'gold',
        pose: { x: 1, z: 2, facing: 0.5, aboard: false },
      });
      assert.equal(joinA.roomId, 'kp-1');
      assert.equal(joinA.seat, 0);
      assert.equal(roomsA.activeTransport(), 'colyseus');
      assert.equal(roomsA.hostUid(), 'uidA');
      assert.deepEqual(presenceRoomsA, ['kp-1']);

      const joinB = await roomsB.join({
        name: 'Bob',
        color: 'jade',
        pose: { x: -3, z: 4, facing: -0.2, aboard: false },
      });
      assert.equal(joinB.roomId, 'kp-1');
      assert.equal(joinB.seat, 1);
      assert.equal(roomsB.activeTransport(), 'colyseus');

      const sawBob = await waitFor(() => eventsA.some((e) => e.type === 'added' && e.uid === 'uidB'));
      assert.equal(sawBob, true, 'Alice phải thấy Bob vào phòng');

      // Bob di chuyển (vượt 80m để kiểm server clamp)
      backend.advance(200);
      const sent = roomsB.tickPose({ x: 99, z: -12.5, facing: 1.25, aboard: true });
      assert.equal(sent, true);

      const sawMove = await waitFor(() => eventsA.some(
        (e) => e.uid === 'uidB' && e.player && Math.abs(e.player.x - 80) < 0.01 && e.player.a === 1,
      ));
      assert.equal(sawMove, true, 'Alice phải nhận vị trí mới đã clamp ±80 và aboard=1 từ Bob');

      // Alice rời phòng → Bob lên làm host
      const eventsB = [];
      const offB = roomsB.watchPlayers((ev) => eventsB.push(ev));
      await roomsA.leave();
      assert.equal(presenceRoomsA.at(-1), null);

      const hostShifted = await waitFor(() => roomsB.hostUid() === 'uidB');
      assert.equal(hostShifted, true, 'Bob phải trở thành chủ phòng sau khi Alice rời');

      offA();
      offB();
      await roomsB.leave();
    } finally {
      await server.close();
    }

    // 3) Fallback tự động sang Firebase RTDB khi server Colyseus không phản hồi
    const fallbackBackend = createMemoryBackend();
    const storeC = fallbackBackend.client('uidC');
    const hybrid = createHybridRoomService(storeC, {}, {
      colyseusUrl: 'http://127.0.0.1:1', // cổng không tồn tại
      connectTimeoutMs: 400,
      getIdToken: async () => 'tok-c',
      colyseusModule: colyseusClient,
    });
    const res = await hybrid.join({ name: 'Chi', color: 'red', pose: { x: 0, z: 0, facing: 0, aboard: false } });
    assert.equal(res.roomId, 'kp-1');
    assert.equal(hybrid.activeTransport(), 'firebase');
    await hybrid.leave();
  });
});
