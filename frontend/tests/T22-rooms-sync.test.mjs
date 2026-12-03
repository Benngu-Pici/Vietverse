// T22 — Phòng khám phá & đồng bộ vị trí (logic + dịch vụ): ghế 0..7, chọn phòng, chủ phòng, 4 Hz, nội suy.
// Spec: docs/specs/T22.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

const loadConfig = () => import('../src/online/config.js');
const loadCodec = () => import('../src/online/logic/positionCodec.js');
const loadInterp = () => import('../src/online/logic/interpolation.js');
const loadHost = () => import('../src/online/logic/hostElection.js');
const loadRoomPick = () => import('../src/online/logic/roomPick.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

const DEFAULT_POSE = { x: 0, z: 3.5, facing: 0, aboard: false };

function approx(actual, expected, eps = 1e-4, msg = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${msg ? `${msg}: ` : ''}kỳ vọng ${expected} ± ${eps}, nhận ${actual}`
  );
}

describe('T22 · Config & logic thuần phòng + vị trí', () => {
  test('config.js bổ sung hằng số phòng/nội suy và path builders đúng schema (kể cả ghế 0)', async () => {
    const cfg = await loadConfig();
    assert.equal(cfg.ROOM_PREFIX, 'kp-');
    assert.equal(cfg.ROOM_SEATS_MAX, 8);
    assert.equal(cfg.POSE_KEEPALIVE_MS, 20000);
    assert.equal(cfg.PLAYER_STALE_MS, 60000);
    assert.equal(cfg.POSE_MIN_MOVE, 0.05);
    assert.equal(cfg.POSE_MIN_TURN, 0.05);
    assert.equal(cfg.INTERP_DELAY_MS, 180);
    assert.equal(cfg.INTERP_MAX_EXTRAP_MS, 250);
    assert.equal(cfg.INTERP_SNAP_DIST, 8);
    assert.equal(cfg.WORLD_LIMIT, 80);

    const { paths } = cfg;
    assert.equal(paths.room('kp-1'), 'online/rooms/kp-1');
    assert.equal(paths.roomSeats('kp-1'), 'online/rooms/kp-1/seats');
    assert.equal(paths.roomSeats('kp-1', 0), 'online/rooms/kp-1/seats/0');
    assert.equal(paths.roomSeats('kp-1', 7), 'online/rooms/kp-1/seats/7');
    assert.equal(paths.roomPlayers('kp-1'), 'online/rooms/kp-1/players');
    assert.equal(paths.roomPlayers('kp-1', 'uidA'), 'online/rooms/kp-1/players/uidA');
  });

  test('Ca 1: encodePose làm tròn 2 chữ số, chuẩn hóa góc [-π, π], kẹp ±80 và decodePose phục hồi đúng', async () => {
    const { encodePose, decodePose } = await loadCodec();

    const enc = encodePose({ x: 1.23456, z: -2.5, facing: 4, aboard: true }, 7);
    const expectedF = Math.round((4 - 2 * Math.PI) * 100) / 100;
    assert.deepEqual(enc, { x: 1.23, z: -2.5, f: expectedF, a: 1, s: 7 });

    const clamped = encodePose({ x: 200, z: -150, facing: -4, aboard: false }, 2);
    assert.equal(clamped.x, 80);
    assert.equal(clamped.z, -80);
    assert.ok(clamped.f >= -Math.PI && clamped.f <= Math.PI);
    assert.equal(clamped.a, 0);
    assert.equal(clamped.s, 2);

    const dec = decodePose({ ...enc, at: 123456 });
    assert.deepEqual(dec, {
      x: 1.23,
      z: -2.5,
      facing: expectedF,
      aboard: true,
      seq: 7,
      at: 123456,
    });
    assert.equal(decodePose({ x: 0, z: 0, f: 0, a: 0, s: 1, at: 99 }).aboard, false);
  });

  test('Ca 2: createPoseSender kiểm tần số 4 Hz, ngưỡng di chuyển/quay, keepalive 20 s và đổi aboard', async () => {
    const { createPoseSender } = await loadCodec();
    const sender = createPoseSender({ hz: 4 });
    const p0 = { x: 0, z: 0, facing: 0, aboard: false };

    // Lần đầu luôn gửi
    assert.equal(sender.shouldSend(p0, 0), true);
    sender.markSent(p0, 0);

    // Chưa đủ 250 ms dù di chuyển 1 m → false
    assert.equal(sender.shouldSend({ x: 1, z: 0, facing: 0, aboard: false }, 100), false);
    // Đủ 250 ms và di chuyển 1 m → true
    assert.equal(sender.shouldSend({ x: 1, z: 0, facing: 0, aboard: false }, 250), true);
    // Đủ 250 ms nhưng đứng yên (hoặc dịch chuyển dưới ngưỡng 0.05) → false
    assert.equal(sender.shouldSend(p0, 250), false);
    assert.equal(sender.shouldSend({ x: 0.01, z: 0.01, facing: 0.01, aboard: false }, 250), false);
    // Đủ 20 000 ms đứng yên → keepalive true
    assert.equal(sender.shouldSend(p0, 20000), true);
    // Đổi aboard ở t = 300 → true
    assert.equal(sender.shouldSend({ x: 0, z: 0, facing: 0, aboard: true }, 300), true);
    // Quay vượt ngưỡng 0.05 rad ở t = 300 → true
    assert.equal(sender.shouldSend({ x: 0, z: 0, facing: 0.2, aboard: false }, 300), true);
  });

  test('Ca 3, Ca 4, Ca 5, Ca 6, Ca 7: nội suy, ngoại suy ≤ 250 ms, snap > 8 m, lerpAngle và bỏ mẫu trễ', async () => {
    const { createInterpBuffer, lerpAngle } = await loadInterp();

    // Rỗng → null
    const buf = createInterpBuffer();
    assert.equal(buf.sample(1000), null);

    // Ca 3: Nội suy giữa (t=1000, x=0) và (t=1250, x=1) tại now=1305 (renderT=1125)
    buf.push({ t: 1000, x: 0, z: 0, f: 0, a: 0 });
    buf.push({ t: 1250, x: 1, z: 0, f: 0.4, a: 0 });

    const before = buf.sample(1000); // renderT = 820 < 1000 → mẫu đầu
    approx(before.x, 0);

    const mid = buf.sample(1305);
    approx(mid.x, 0.5, 1e-4, 'nội suy x');
    approx(mid.f, 0.2, 1e-4, 'nội suy f');
    assert.equal(mid.moving, true);

    // Ca 4: Ngoại suy tối đa 250 ms
    const ext100 = buf.sample(1250 + 180 + 100);
    approx(ext100.x, 1.4, 1e-4, 'ngoại suy 100 ms');
    assert.equal(ext100.moving, true);

    const ext1000 = buf.sample(1250 + 180 + 1000);
    approx(ext1000.x, 2.0, 1e-4, 'ngoại suy bị kẹp ở 250 ms');
    assert.equal(ext1000.moving, false, 'quá hạn ngoại suy phải moving=false');

    // Ca 7: Mẫu đến trễ hoặc trùng t bị bỏ qua
    buf.push({ t: 1200, x: 99, z: 0, f: 0, a: 0 });
    buf.push({ t: 1250, x: 88, z: 0, f: 0, a: 0 });
    approx(buf.sample(1250 + 180).x, 1.0, 1e-4, 'mẫu trễ/trùng phải bị bỏ qua');

    // Reset → rỗng
    buf.reset();
    assert.equal(buf.sample(2000), null);

    // Ca 5: Snap khi khoảng cách > 8 m
    const snapBuf = createInterpBuffer();
    snapBuf.push({ t: 1000, x: 0, z: 0, f: 0, a: 0 });
    snapBuf.push({ t: 1250, x: 20, z: 0, f: 1, a: 0 });
    approx(snapBuf.sample(1305).x, 0, 1e-4, 'trước thời điểm mẫu sau giữ nguyên mẫu trước');
    approx(snapBuf.sample(1250 + 180).x, 20, 1e-4, 'từ thời điểm mẫu sau nhảy thẳng tới 20');

    // Ca 6: lerpAngle đi theo đường ngắn nhất qua ±π
    const a1 = lerpAngle(3.1, -3.1, 0.5);
    assert.ok(Math.abs(a1) > 3.1, `lerpAngle(3.1, -3.1, 0.5) phải gần ±π, nhận ${a1}`);
    const a2 = lerpAngle(-3.1, 3.1, 0.5);
    assert.ok(Math.abs(a2) > 3.1, `lerpAngle(-3.1, 3.1, 0.5) phải gần ±π, nhận ${a2}`);
    approx(lerpAngle(0, 1, 0.5), 0.5);
  });

  test('Ca 8: electHost chọn người không treo có j nhỏ nhất, hòa thì uid nhỏ hơn theo chuỗi', async () => {
    const { electHost } = await loadHost();
    const now = 1_700_000_100_000;

    assert.equal(
      electHost(
        {
          b: { j: 1, at: now },
          a: { j: 1, at: now },
          c: { j: 0, at: now - 70000 },
        },
        { now }
      ),
      'a'
    );

    assert.equal(
      electHost(
        {
          z: { j: 10, at: now },
          a: { j: 20, at: now },
        },
        { now }
      ),
      'z'
    );

    assert.equal(electHost({ stale: { j: 1, at: now - 70000 } }, { now }), null);
    assert.equal(electHost({}, { now }), null);
    assert.equal(electHost(null, { now }), null);
  });

  test('Ca 9 & Ca 10: freeSeat và pickRoom ưu tiên preferRoomIds → đông nhất chưa đầy → số nhỏ nhất', async () => {
    const { freeSeat, pickRoom } = await loadRoomPick();
    const now = 1_700_000_100_000;

    // Ca 9: ghế 0, 1 bận, ghế 2 treo → 2
    assert.equal(
      freeSeat(
        {
          u0: { seat: 0, at: now },
          u1: { seat: 1, at: now },
          u2: { seat: 2, at: now - 70000 },
        },
        { maxSize: 8, now }
      ),
      2
    );

    const fullRoom = Object.fromEntries(
      Array.from({ length: 8 }, (_, seat) => [`p${seat}`, { seat, at: now }])
    );
    assert.equal(freeSeat(fullRoom, { maxSize: 8, now }), -1);
    assert.equal(freeSeat(null, { maxSize: 8, now }), 0);

    // Ca 10: kp-1 (8), kp-2 (3), kp-3 (5)
    const makeRoom = (n) => Object.fromEntries(
      Array.from({ length: n }, (_, seat) => [`u${seat}`, { seat, at: now }])
    );
    const rooms = {
      'kp-1': makeRoom(8),
      'kp-2': makeRoom(3),
      'kp-3': makeRoom(5),
    };

    const best = pickRoom(rooms, { maxSize: 8, now });
    assert.equal(best.roomId, 'kp-3');
    assert.equal(best.seat, 5);

    const preferred = pickRoom(rooms, { maxSize: 8, now, preferRoomIds: ['kp-2'] });
    assert.equal(preferred.roomId, 'kp-2');
    assert.equal(preferred.seat, 3);

    const preferFullFallback = pickRoom(rooms, { maxSize: 8, now, preferRoomIds: ['kp-1', 'kp-2'] });
    assert.equal(preferFullFallback.roomId, 'kp-2');

    // Tất cả đầy → null
    assert.equal(
      pickRoom({ 'kp-1': makeRoom(8), 'kp-2': makeRoom(8) }, { maxSize: 8, now }),
      null
    );

    // Phòng rỗng → chọn số nhỏ nhất (so sánh số học kp-2 < kp-10)
    const emptyPick = pickRoom({ 'kp-10': null, 'kp-2': null }, { maxSize: 8, now });
    assert.deepEqual(emptyPick, { roomId: 'kp-2', seat: 0 });
  });
});

describe('T22 · roomService qua memoryStore', () => {
  test('Ca 11: 8 client join cùng kp-1 với ghế 0..7 khác nhau; client thứ 9 vào kp-2', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    const seats = new Set();
    for (let i = 0; i < 8; i += 1) {
      const c = createOnline({ store: be.client(`u${i}`) });
      const res = await c.rooms.join({ name: `Khách ${i}`, color: 'blue', pose: DEFAULT_POSE });
      assert.equal(res.roomId, 'kp-1');
      seats.add(res.seat);
    }
    assert.deepEqual([...seats].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);

    const c9 = createOnline({ store: be.client('u8') });
    const res9 = await c9.rooms.join({ name: 'Khách 8', color: 'red', pose: DEFAULT_POSE });
    assert.equal(res9.roomId, 'kp-2');
    assert.equal(res9.seat, 0);
  });

  test('Ca 12: maxRooms: 1 với 8 người → client thứ 9 bị từ chối rooms_full', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    for (let i = 0; i < 8; i += 1) {
      const c = createOnline({ store: be.client(`u${i}`), config: { maxRooms: 1 } });
      await c.rooms.join({ name: `Khách ${i}`, color: 'blue', pose: DEFAULT_POSE });
    }

    const c9 = createOnline({ store: be.client('u8'), config: { maxRooms: 1 } });
    await assert.rejects(
      () => c9.rooms.join({ name: 'Khách 8', color: 'blue', pose: DEFAULT_POSE }),
      /rooms_full/
    );
  });

  test('Ca 13: client ghế 3 disconnect() giải phóng seats/3 và players/uid; client mới lấy lại ghế 3', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    let storeSeat3 = null;
    let uidSeat3 = null;
    for (let i = 0; i < 5; i += 1) {
      const uid = `u${i}`;
      const st = be.client(uid);
      const c = createOnline({ store: st });
      const res = await c.rooms.join({ name: `Khách ${i}`, color: 'blue', pose: DEFAULT_POSE });
      if (res.seat === 3) {
        storeSeat3 = st;
        uidSeat3 = uid;
      }
    }
    assert.ok(storeSeat3, 'phải có client ở ghế 3');

    await storeSeat3.disconnect();
    await be.flush();

    assert.equal(be.dump('online/rooms/kp-1/seats/3'), undefined);
    assert.equal(be.dump(`online/rooms/kp-1/players/${uidSeat3}`), undefined);

    const newcomer = createOnline({ store: be.client('uNew') });
    const joined = await newcomer.rooms.join({ name: 'Người mới', color: 'green', pose: DEFAULT_POSE });
    assert.deepEqual(joined, { roomId: 'kp-1', seat: 3 });
  });

  test('Ca 14: người treo quá 60 s bị client mới chiếm lại ghế', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();
    const now = be.client('uNew').now();

    be.seed('online/rooms/kp-1/seats/0', 'uGhost');
    be.seed('online/rooms/kp-1/players/uGhost', {
      seat: 0,
      j: now - 120_000,
      n: 'Bóng Ma',
      c: 'blue',
      x: 0,
      z: 0,
      f: 0,
      a: 0,
      s: 0,
      at: now - 70_000,
    });

    const newcomer = createOnline({ store: be.client('uNew') });
    const joined = await newcomer.rooms.join({ name: 'Lữ khách', color: 'red', pose: DEFAULT_POSE });
    assert.deepEqual(joined, { roomId: 'kp-1', seat: 0 });
    assert.equal(be.dump('online/rooms/kp-1/seats/0'), 'uNew');
  });

  test('Ca 15: hostUid chọn người join đầu và chuyển giao khi chủ phòng leave() + đồng bộ presence roomId', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });

    let presenceA = null;
    const unsubPres = a.presence.watch('uidA', (st) => { presenceA = st; });
    const stopPres = await a.presence.start({ playing: true });

    const joinA = await a.rooms.join({ name: 'An', color: 'blue', pose: DEFAULT_POSE });
    be.advance(100);
    await b.rooms.join({ name: 'Bình', color: 'red', pose: DEFAULT_POSE });
    await be.flush();

    assert.equal(presenceA.roomId, joinA.roomId, 'join phải cập nhật presence.roomId');
    assert.equal(a.rooms.hostUid(), 'uidA');
    assert.equal(b.rooms.hostUid(), 'uidA');

    await a.rooms.leave();
    await be.flush();

    assert.equal(a.rooms.current(), null);
    assert.equal(presenceA.roomId, null, 'leave phải xóa presence.roomId');
    assert.equal(b.rooms.hostUid(), 'uidB');

    await stopPres();
    unsubPres();
  });

  test('Ca 16: tickPose gọi 60 lần trong 1 s khi di chuyển ghi đúng 4 lần; đứng yên 10 s ghi 0 lần', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    // Phần 1: đứng yên 10 s → 0 lần ghi
    const rawStill = be.client('uidStill');
    let stillWrites = 0;
    const spyStill = {
      ...rawStill,
      update: (...args) => { stillWrites += 1; return rawStill.update(...args); },
      set: (...args) => { stillWrites += 1; return rawStill.set(...args); },
    };
    const cStill = createOnline({ store: spyStill });
    await cStill.rooms.join({ name: 'Đứng Yên', color: 'blue', pose: DEFAULT_POSE });
    stillWrites = 0;

    let stillSent = 0;
    for (let i = 1; i <= 100; i += 1) {
      be.advance(100); // tổng 10 000 ms (< keepalive 20 000 ms)
      if (cStill.rooms.tickPose(DEFAULT_POSE)) stillSent += 1;
    }
    assert.equal(stillSent, 0);
    assert.equal(stillWrites, 0);

    // Phần 2: di chuyển liên tục 60 khung trong đúng 1000 ms → đúng 4 lần ghi
    const rawMove = be.client('uidMove');
    let moveWrites = 0;
    const spyMove = {
      ...rawMove,
      update: (...args) => { moveWrites += 1; return rawMove.update(...args); },
      set: (...args) => { moveWrites += 1; return rawMove.set(...args); },
    };
    const cMove = createOnline({ store: spyMove });
    await cMove.rooms.join({ name: 'Di Chuyển', color: 'red', pose: DEFAULT_POSE });
    moveWrites = 0;

    let moveSent = 0;
    let prevElapsed = 0;
    for (let i = 1; i <= 60; i += 1) {
      const elapsed = Math.round((i * 1000) / 60);
      be.advance(elapsed - prevElapsed);
      prevElapsed = elapsed;
      if (cMove.rooms.tickPose({ x: i * 0.1, z: 3.5, facing: 0, aboard: false })) {
        moveSent += 1;
      }
    }
    assert.equal(moveSent, 4);
    assert.equal(moveWrites, 4);
  });

  test('Ca 17: watchPlayers nhận added, changed, removed cho người khác và không bao giờ nhận chính mình', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });

    await a.rooms.join({ name: 'An', color: 'blue', pose: DEFAULT_POSE });
    await b.rooms.join({ name: 'Bình', color: 'red', pose: DEFAULT_POSE });

    const events = [];
    const off = b.rooms.watchPlayers((e) => events.push(e));
    await be.flush();

    assert.equal(events.some((e) => e.uid === 'uidB'), false, 'watchPlayers phải bỏ qua chính mình');
    assert.equal(events.some((e) => e.type === 'added' && e.uid === 'uidA'), true);

    be.advance(300);
    a.rooms.tickPose({ x: 3.2, z: 4.1, facing: 1.0, aboard: false });
    await be.flush();
    assert.equal(events.some((e) => e.type === 'changed' && e.uid === 'uidA'), true);

    await a.rooms.leave();
    await be.flush();
    assert.equal(events.some((e) => e.type === 'removed' && e.uid === 'uidA'), true);
    assert.equal(events.some((e) => e.uid === 'uidB'), false);

    off();
  });

  test('Ca 18: onDisconnectSet(players/me, null) và onDisconnectSet(seats/seat, null) được gọi TRƯỚC set(players/me)', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const be = createMemoryBackend();

    const raw = be.client('uidA');
    const ops = [];
    const spyStore = {
      ...raw,
      onDisconnectSet: (p, v) => {
        ops.push({ op: 'onDisconnectSet', path: p, value: v });
        return raw.onDisconnectSet(p, v);
      },
      set: (p, v) => {
        ops.push({ op: 'set', path: p, value: v });
        return raw.set(p, v);
      },
    };

    const online = createOnline({ store: spyStore });
    const { roomId, seat } = await online.rooms.join({ name: 'An', color: 'blue', pose: DEFAULT_POSE });

    const playerPath = `online/rooms/${roomId}/players/uidA`;
    const seatPath = `online/rooms/${roomId}/seats/${seat}`;

    const setIdx = ops.findIndex((o) => o.op === 'set' && o.path === playerPath);
    const discPlayerIdx = ops.findIndex((o) => o.op === 'onDisconnectSet' && o.path === playerPath && o.value === null);
    const discSeatIdx = ops.findIndex((o) => o.op === 'onDisconnectSet' && o.path === seatPath && o.value === null);

    assert.ok(setIdx >= 0, 'join phải gọi store.set cho players/uidA');
    assert.ok(discPlayerIdx >= 0 && discPlayerIdx < setIdx, 'onDisconnectSet(players/me, null) phải trước set');
    assert.ok(discSeatIdx >= 0 && discSeatIdx < setIdx, 'onDisconnectSet(seats/seat, null) phải trước set');
  });

  test('Biên bổ sung: keepalive 20 s khi đứng yên, tự join lại sau reconnect, và sample() tái sử dụng object', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const { createInterpBuffer } = await loadInterp();
    const be = createMemoryBackend();

    const stA = be.client('uidA');
    const a = createOnline({ store: stA });
    const joined = await a.rooms.join({ name: 'An', color: 'blue', pose: DEFAULT_POSE });
    assert.equal(joined.roomId, 'kp-1');

    // Đứng yên 19 999 ms → chưa gửi; đủ 20 000 ms → gửi keepalive
    be.advance(19_999);
    assert.equal(a.rooms.tickPose(DEFAULT_POSE), false);
    be.advance(1);
    assert.equal(a.rooms.tickPose(DEFAULT_POSE), true);

    // Mất kết nối rồi có lại → tự join lại phòng cũ
    await stA.disconnect();
    await be.flush();
    assert.equal(be.dump(`online/rooms/kp-1/players/uidA`), undefined);
    await stA.reconnect();
    await be.flush();
    assert.equal(a.rooms.current()?.roomId, 'kp-1');
    assert.ok(be.dump(`online/rooms/kp-1/players/uidA`), 'sau reconnect phải tự tạo lại bản ghi player');

    // sample() tái sử dụng cùng tham chiếu object (không cấp phát mỗi khung hình)
    const buf = createInterpBuffer();
    buf.push({ t: 1000, x: 0, z: 0, f: 0, a: 0 });
    buf.push({ t: 1250, x: 1, z: 0, f: 0, a: 0 });
    const ref1 = buf.sample(1300);
    const ref2 = buf.sample(1350);
    assert.equal(ref1, ref2, 'sample() phải tái sử dụng object đầu ra');
  });
});

describe('T22 · Kiểm tra tĩnh rules phòng online/rooms', () => {
  test('Ca 19: database.rules.json có nhánh online.rooms.$room.seats.$seat với /^[0-7]$/ và now - 60000', () => {
    const rulesPath = path.join(REPO_ROOT, 'database.rules.json');
    const json = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
    const rooms = json.rules?.online?.rooms;
    assert.ok(rooms, 'thiếu nhánh rules.online.rooms');

    const roomKey = Object.keys(rooms).find((k) => k.startsWith('$'));
    assert.ok(roomKey, 'thiếu wildcard $room trong online.rooms');
    const roomNode = rooms[roomKey];
    assert.equal(typeof roomNode['.read'], 'string');

    const seatsNode = roomNode.seats;
    assert.ok(seatsNode, 'thiếu nhánh seats trong online.rooms.$room');
    const seatKey = Object.keys(seatsNode).find((k) => k.startsWith('$'));
    assert.ok(seatKey, 'thiếu wildcard $seat trong seats');
    const seatText = JSON.stringify(seatsNode[seatKey]);
    assert.ok(seatText.includes('/^[0-7]$/'), 'rules ghế phải kiểm khớp /^[0-7]$/');
    assert.ok(seatText.includes('now - 60000'), 'rules ghế phải kiểm người treo now - 60000');

    const playersNode = roomNode.players;
    assert.ok(playersNode, 'thiếu nhánh players trong online.rooms.$room');
    const playersText = JSON.stringify(playersNode);
    assert.ok(playersText.includes('80'), 'rules players phải giới hạn tọa độ ±80');
    assert.ok(playersText.includes('now - 60000'), 'rules players phải cho phép dọn người treo now - 60000');
  });
});
