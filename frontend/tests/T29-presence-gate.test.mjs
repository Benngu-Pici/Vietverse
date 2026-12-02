// T29 — Hiện diện online/offline/đang chơi nhiều tab + công tắc online.
// Spec: docs/specs/T29.md (mục 1–7).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

const loadConfig = () => import('../src/online/config.js');
const loadPresenceLogic = () => import('../src/online/logic/presence.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

describe('T29 · Logic thuần presence & onlineGate', () => {
  test('config.js bổ sung đường dẫn presence, presenceConn, lastSeen', async () => {
    const { paths } = await loadConfig();
    assert.equal(paths.presence('u1'), 'online/presence/u1');
    assert.equal(paths.presenceConn('u1', 'c1'), 'online/presence/u1/connections/c1');
    assert.equal(paths.lastSeen('u1'), 'online/presence/u1/lastSeen');
  });

  test('Ca 1: summarizePresence(null) và {} → offline, tabs 0, roomId null', async () => {
    const { PRESENCE, summarizePresence } = await loadPresenceLogic();
    assert.deepEqual(PRESENCE, { OFFLINE: 'offline', ONLINE: 'online', PLAYING: 'playing' });
    assert.deepEqual(summarizePresence(null), { status: 'offline', tabs: 0, roomId: null });
    assert.deepEqual(summarizePresence({}), { status: 'offline', tabs: 0, roomId: null });
  });

  test('Ca 2: hai kết nối playing:false → online, tabs:2', async () => {
    const { summarizePresence } = await loadPresenceLogic();
    const res = summarizePresence({
      c1: { at: 100, playing: false },
      c2: { at: 200, playing: false },
    });
    assert.deepEqual(res, { status: 'online', tabs: 2, roomId: null });
  });

  test('Ca 3: kết nối playing ưu tiên và chọn roomId của kết nối playing mới nhất', async () => {
    const { summarizePresence } = await loadPresenceLogic();
    const res = summarizePresence({
      c1: { at: 1, playing: false },
      c2: { at: 5, playing: true, roomId: 'kp-2' },
    });
    assert.deepEqual(res, { status: 'playing', tabs: 2, roomId: 'kp-2' });

    const multiPlaying = summarizePresence({
      c1: { at: 5, playing: true, roomId: 'kp-1' },
      c2: { at: 12, playing: true, roomId: 'kp-3' },
      c3: { at: 20, playing: false },
    });
    assert.deepEqual(multiPlaying, { status: 'playing', tabs: 3, roomId: 'kp-3' });
  });

  test('Ca 4: onlineGate kiểm đúng thứ tự guest → offline_param → user_off → kill_switch', async () => {
    const { onlineGate, presenceLabel } = await loadPresenceLogic();

    assert.deepEqual(
      onlineGate({ uid: null, search: '?offline', stored: '0', config: { enabled: false } }),
      { allowed: false, reason: 'guest' }
    );
    assert.deepEqual(
      onlineGate({ uid: 'u1', search: '?debug&offline', stored: '0', config: { enabled: false } }),
      { allowed: false, reason: 'offline_param' }
    );
    assert.deepEqual(
      onlineGate({ uid: 'u1', search: '?debug', stored: '0', config: { enabled: false } }),
      { allowed: false, reason: 'user_off' }
    );
    assert.deepEqual(
      onlineGate({ uid: 'u1', search: '?debug', stored: '1', config: { enabled: false } }),
      { allowed: false, reason: 'kill_switch' }
    );
    assert.deepEqual(
      onlineGate({ uid: 'u1', search: '?debug', stored: '1', config: { enabled: true } }),
      { allowed: true, reason: null }
    );
    assert.deepEqual(
      onlineGate({ uid: 'u1', search: '', stored: null, config: null }),
      { allowed: true, reason: null }
    );

    assert.equal(presenceLabel('offline'), 'Ngoại tuyến');
    assert.equal(presenceLabel('online'), 'Trực tuyến');
    assert.equal(presenceLabel('playing'), 'Đang ở Bến');
  });
});

describe('T29 · presenceService nhiều tab qua memoryStore', () => {
  test('Ca 5 & Ca 6: 2 tab cùng UID gộp trạng thái playing → đóng tab2 về online → đóng tab1 về offline + lastSeen', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const s1 = be.client('uidA');
    const s2 = be.client('uidA');
    const tab1 = createOnline({ store: s1 });
    const tab2 = createOnline({ store: s2 });

    let latest = null;
    const unsub = tab1.presence.watch('uidA', (state) => { latest = state; });

    await tab1.presence.start({ playing: false });
    await tab2.presence.start({ playing: true });
    await be.flush();

    assert.ok(latest);
    assert.equal(latest.status, 'playing');
    assert.equal(latest.tabs, 2);

    // Đóng tab 2 (disconnect) → còn tab 1 online
    be.advance(500);
    await s2.disconnect();
    await be.flush();
    assert.equal(latest.status, 'online');
    assert.equal(latest.tabs, 1);

    // Đóng tab 1 (disconnect) → offline, lastSeen là số
    be.advance(500);
    await s1.disconnect();
    await be.flush();
    assert.equal(latest.status, 'offline');
    assert.equal(latest.tabs, 0);
    assert.equal(typeof latest.lastSeen, 'number');

    unsub();
  });

  test('Ca 7: stop() xóa bản ghi kết nối ngay lập tức và cập nhật lastSeen không cần disconnect', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const tab1 = createOnline({ store: be.client('uidA') });

    let latest = null;
    const unsub = tab1.presence.watch('uidA', (state) => { latest = state; });

    const stop1 = await tab1.presence.start({ playing: false });
    await be.flush();
    assert.equal(latest.status, 'online');
    assert.equal(latest.tabs, 1);
    assert.equal(Object.keys(be.dump('online/presence/uidA/connections') || {}).length, 1);

    be.advance(1000);
    await stop1();
    await be.flush();

    assert.equal(be.dump('online/presence/uidA/connections'), undefined);
    assert.equal(latest.status, 'offline');
    assert.equal(latest.tabs, 0);
    assert.equal(typeof be.dump('online/presence/uidA/lastSeen'), 'number');

    unsub();
  });

  test('Ca 8: trong start(), onDisconnectSet phải được gọi TRƯỚC set() bản ghi kết nối', async () => {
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
    const stop = await online.presence.start({ playing: true });
    await be.flush();

    const setIdx = ops.findIndex(
      (o) => o.op === 'set' && o.path.startsWith('online/presence/uidA/connections/')
    );
    assert.ok(setIdx >= 0, 'phải ghi bản ghi kết nối bằng store.set');

    const connPath = ops[setIdx].path;
    const discConnIdx = ops.findIndex(
      (o) => o.op === 'onDisconnectSet' && o.path === connPath && o.value === null
    );
    const discLastSeenIdx = ops.findIndex(
      (o) => o.op === 'onDisconnectSet' && o.path === 'online/presence/uidA/lastSeen'
    );

    assert.ok(discConnIdx >= 0 && discConnIdx < setIdx, 'onDisconnectSet(conn, null) phải gọi trước set(conn)');
    assert.ok(discLastSeenIdx >= 0 && discLastSeenIdx < setIdx, 'onDisconnectSet(lastSeen) phải gọi trước set(conn)');

    await stop();
  });

  test('Ca 9: reconnect() sau disconnect() tạo connId mới và phục hồi trạng thái; setActivity cập nhật roomId', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const s1 = be.client('uidA');
    const tab1 = createOnline({ store: s1 });

    let latest = null;
    const unsub = tab1.presence.watch('uidA', (state) => { latest = state; });

    const stop = await tab1.presence.start({ playing: false });
    await be.flush();

    const connIds1 = Object.keys(be.dump('online/presence/uidA/connections') || {});
    assert.equal(connIds1.length, 1);

    await tab1.presence.setActivity({ playing: true, roomId: 'kp-1' });
    await be.flush();
    assert.equal(latest.status, 'playing');
    assert.equal(latest.roomId, 'kp-1');

    be.advance(500);
    await s1.disconnect();
    await be.flush();
    assert.equal(latest.status, 'offline');

    be.advance(500);
    await s1.reconnect();
    await be.flush();

    const connIds2 = Object.keys(be.dump('online/presence/uidA/connections') || {});
    assert.equal(connIds2.length, 1);
    assert.notEqual(connIds2[0], connIds1[0], 'reconnect phải tạo connId mới');
    assert.notEqual(latest.status, 'offline');
    assert.equal(latest.tabs, 1);

    await stop();
    unsub();
  });
});

describe('T29 · Kiểm tra tĩnh rules presence', () => {
  test('Ca 10: database.rules.json có nhánh online.presence.$uid với .read kiểm tra online/friends/', () => {
    const rulesPath = path.join(REPO_ROOT, 'database.rules.json');
    assert.equal(fs.existsSync(rulesPath), true, 'thiếu file database.rules.json');
    const json = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
    const presence = json.rules?.online?.presence;
    assert.ok(presence, 'thiếu nhánh rules.online.presence');
    const uidKey = Object.keys(presence).find((k) => k.startsWith('$'));
    assert.ok(uidKey, 'thiếu khóa wildcard $uid trong online.presence');
    const uidNode = presence[uidKey];
    assert.equal(typeof uidNode['.read'], 'string');
    assert.ok(uidNode['.read'].includes('online/friends/'), '.read phải cho bạn bè trong online/friends/ đọc');
    assert.equal(typeof uidNode['.write'], 'string');
    assert.match(uidNode['.write'], /auth\.uid\s*==/);
    assert.ok(uidNode.connections, 'thiếu nhánh connections trong online.presence.$uid');
    assert.ok(uidNode.lastSeen, 'thiếu nhánh lastSeen trong online.presence.$uid');
  });
});
