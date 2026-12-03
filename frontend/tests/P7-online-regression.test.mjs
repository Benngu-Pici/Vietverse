// Test hồi quy Pha 7 (T19, T29, T20): bảo vệ hành vi hiện có không bị phá vỡ bởi lớp online.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ground from '../src/game/world/ground.js';
import { getDefaultNpcs } from '../src/game/content/npcRegistry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '../src');

describe('Hồi quy Pha 7 · Bảo vệ API cũ & cô lập bundle trang chủ', () => {
  test('ground.js giữ đủ export V1 và cầu nối V2', () => {
    for (const fn of ['surface', 'walkable', 'canRow', 'landingFor', 'terrainHeight', 'regionAt']) {
      assert.equal(typeof ground[fn], 'function', `ground.js thiếu hàm ${fn}`);
    }
    assert.equal(typeof ground.SPAWN.x, 'number');
    assert.equal(typeof ground.SPAWN.z, 'number');
    assert.equal(ground.walkable(ground.SPAWN.x, ground.SPAWN.z), true);
    assert.equal(Array.isArray(ground.TELEPORT_SPOTS_V2), true, 'TELEPORT_SPOTS_V2 phải là mảng');
    assert.deepEqual(
      ground.TELEPORT_SPOTS_V2.map((s) => s.id),
      ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu']
    );
  });

  test('npcRegistry.js vẫn trả đủ 3 NPC mặc định chuẩn hóa', () => {
    const npcs = getDefaultNpcs();
    assert.equal(npcs.length, 3);
    assert.deepEqual(
      npcs.map((n) => n.name),
      ['An Nhiên', 'Hải An', 'Minh Khang']
    );
  });

  test('config/firebase.js giữ nguyên các export cốt lõi', () => {
    const src = fs.readFileSync(path.join(SRC_DIR, 'config/firebase.js'), 'utf8');
    for (const sym of ['firebaseConfig', 'app', 'auth', 'googleProvider', 'db', 'rtdb', 'AI_CHAT_ENDPOINT']) {
      assert.match(src, new RegExp(`export\\s+const\\s+${sym}\\b`), `config/firebase.js thiếu export ${sym}`);
    }
  });

  test('HomePage.jsx và App.jsx không import online/ để giữ nguyên kích thước chunk trang chủ', () => {
    for (const rel of ['pages/HomePage.jsx', 'App.jsx']) {
      const src = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
      assert.doesNotMatch(src, /['"][^'"]*\/online(?:\/|['"])/, `${rel} không được import module online/`);
    }
  });

  // 2026-12-03: người dùng yêu cầu thay tab Minigame bằng trò chơi 3D -> nút dẫn tới /game3d
  test('ProfilePage.jsx giữ nút "Bạn bè & Trò chơi" (dẫn tới /game3d) và không import tĩnh online/transport hay firebaseStore', () => {
    const src = fs.readFileSync(path.join(SRC_DIR, 'pages/ProfilePage.jsx'), 'utf8');
    assert.match(src, /to="\/game3d"/, 'ProfilePage phải có liên kết /game3d');
    assert.match(src, /Bạn bè &amp; Trò chơi/, 'ProfilePage phải giữ nút "Bạn bè & Trò chơi"');
    assert.match(src, /nav-badge/, 'ProfilePage phải giữ badge lời mời cũ');
    assert.doesNotMatch(
      src,
      /^\s*import\s+.*from\s+['"][^'"]*online\/(?:transport|store)/m,
      'ProfilePage không được import tĩnh online/transport hoặc online/store'
    );
  });

  test('GameRoute.jsx không import tĩnh online/transport hay firebaseStore', () => {
    const src = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');
    assert.doesNotMatch(
      src,
      /^\s*import\s+.*from\s+['"][^'"]*online\/(?:transport|store)/m,
      'GameRoute không được import tĩnh online/transport hoặc online/store'
    );
  });

  test('Chỉ duy nhất online/store/firebaseStore.js trong online/ import firebase/database và không import config/firebase', () => {
    const onlineDir = path.join(SRC_DIR, 'online');
    const walk = (dir) => {
      const out = [];
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) out.push(...walk(full));
        else if (/\.(?:js|jsx|mjs)$/.test(ent.name)) out.push(full);
      }
      return out;
    };
    const files = walk(onlineDir);
    const dbImporters = [];
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      const rel = path.relative(onlineDir, f).replace(/\\/g, '/');
      if (/from\s+['"]firebase\/database['"]/.test(src)) dbImporters.push(rel);
      if (rel === 'store/firebaseStore.js') {
        assert.doesNotMatch(
          src,
          /(?:from\s+|import\s*\(\s*)['"][^'"]*config\/firebase/,
          'firebaseStore.js không được import config/firebase.js'
        );
      }
    }
    assert.deepEqual(dbImporters, ['store/firebaseStore.js']);
  });

  test('Biên mở rộng Pha 7: ensureProfile giữ color/look khi undefined, accept báo no_request, setActivity xóa roomId', async () => {
    const { createMemoryBackend } = await import('../src/online/store/memoryStore.js');
    const { createOnline } = await import('../src/online/transport/index.js');

    const be = createMemoryBackend();
    const sA = be.client('uidA');
    const a = createOnline({ store: sA });

    const p1 = await a.profile.ensureProfile({ name: 'An Nhiên', color: 'red', look: { hat: 'nonla' } });
    assert.equal(p1.avatar.color, 'red');
    assert.deepEqual(p1.avatar.look, { hat: 'nonla' });

    // /game3d gọi ensureProfile không truyền color → phải giữ nguyên color 'red'
    be.advance(1000);
    const p2 = await a.profile.ensureProfile({ name: 'An Nhiên', look: { hat: 'nonla' } });
    assert.equal(p2.avatar.color, 'red');
    assert.equal(p2.updatedAt, p1.updatedAt);

    // /profile gọi ensureProfile đổi tên → cập nhật name & nameKey, giữ nguyên look
    be.advance(1000);
    const p3 = await a.profile.ensureProfile({ name: 'Minh An', color: 'red' });
    assert.equal(p3.name, 'Minh An');
    assert.equal(p3.nameKey, 'minh an');
    assert.deepEqual(p3.avatar.look, { hat: 'nonla' });
    assert.ok(p3.updatedAt > p1.updatedAt);

    // friends.accept khi không có lời mời → reject no_request
    await assert.rejects(() => a.friends.accept('uidB'), /no_request/);

    // presence.setActivity xóa roomId bằng null
    let latest = null;
    const unsub = a.presence.watch('uidA', (st) => { latest = st; });
    const stop = await a.presence.start({ playing: true });
    await a.presence.setActivity({ roomId: 'kp-3' });
    await be.flush();
    assert.equal(latest.roomId, 'kp-3');
    await a.presence.setActivity({ roomId: null, playing: false });
    await be.flush();
    assert.equal(latest.status, 'online');
    assert.equal(latest.roomId, null);
    await stop();
    unsub();
  });

  test('online/shutdown.js: chạy teardown presence trước signOut, idempotent, không ném lỗi & tôn trọng timeout', async () => {
    const { registerOnlineShutdown, shutdownOnline } = await import('../src/online/shutdown.js');
    const { createMemoryBackend } = await import('../src/online/store/memoryStore.js');
    const { createOnline } = await import('../src/online/transport/index.js');

    // 1. Bỏ qua non-function, hủy đăng ký hoạt động, lỗi đồng bộ/bất đồng bộ không làm crash
    const noopUnreg = registerOnlineShutdown(null);
    noopUnreg();

    let unregCalled = false;
    const unreg = registerOnlineShutdown(() => { unregCalled = true; });
    unreg();

    let order = [];
    registerOnlineShutdown(() => {
      order.push('sync-throw');
      throw new Error('boom');
    });
    registerOnlineShutdown(async () => {
      order.push('async-reject');
      throw new Error('async-boom');
    });
    registerOnlineShutdown(async () => {
      await Promise.resolve();
      order.push('ok');
    });

    await shutdownOnline(200);
    assert.equal(unregCalled, false);
    assert.deepEqual(order.sort(), ['async-reject', 'ok', 'sync-throw']);

    // Gọi lại không chạy lại hook cũ
    order = [];
    await shutdownOnline(200);
    assert.deepEqual(order, []);

    // 2. Trần thời gian (timeoutMs) không treo nút đăng xuất khi hook bị treo
    registerOnlineShutdown(() => new Promise(() => {}));
    const t0 = Date.now();
    await shutdownOnline(40);
    assert.ok(Date.now() - t0 < 500, 'shutdownOnline phải thoát sau timeoutMs');

    // 3. Tích hợp với presenceService: xóa connections & ghi lastSeen TRƯỚC khi auth về null
    const be = createMemoryBackend();
    const store = be.client('uidOut');
    let signedOut = false;
    const origRemove = store.remove.bind(store);
    const origSet = store.set.bind(store);
    store.remove = async (p) => {
      assert.equal(signedOut, false, `remove(${p}) phải chạy khi auth còn hợp lệ`);
      return origRemove(p);
    };
    store.set = async (p, v) => {
      assert.equal(signedOut, false, `set(${p}) phải chạy khi auth còn hợp lệ`);
      return origSet(p, v);
    };

    const online = createOnline({ store });
    const stop = await online.presence.start({ playing: false });
    await be.flush();
    assert.ok(be.dump('online/presence/uidOut/connections'), 'phải có bản ghi kết nối trước khi đăng xuất');

    let tornDown = false;
    let disposeCount = 0;
    const teardown = () => {
      if (tornDown) return Promise.resolve();
      tornDown = true;
      return Promise.resolve()
        .then(() => stop())
        .finally(() => { disposeCount += 1; store.dispose(); });
    };
    registerOnlineShutdown(teardown);

    be.advance(5000);
    await shutdownOnline(500);
    signedOut = true;
    // Giả lập cleanup unmount chạy sau signOut: phải là no-op, không chạm store nữa
    await teardown();

    assert.equal(be.dump('online/presence/uidOut/connections'), undefined, 'connections phải bị xóa trước signOut');
    assert.equal(typeof be.dump('online/presence/uidOut/lastSeen'), 'number', 'lastSeen phải được ghi trước signOut');
    assert.equal(disposeCount, 1);

    // 4. Kiểm tra tĩnh ProfilePage.jsx dùng import động shutdown.js và gọi trước signOut(auth)
    const profileSrc = fs.readFileSync(path.join(SRC_DIR, 'pages/ProfilePage.jsx'), 'utf8');
    assert.doesNotMatch(profileSrc, /^\s*import\s+.*from\s+['"][^'"]*online\/shutdown/m);
    assert.match(profileSrc, /import\(['"]\.\.\/online\/shutdown\.js['"]\)/);
    assert.match(profileSrc, /await\s+shutdownOnline\(\)[\s\S]*return\s+signOut\(auth\)/);
  });
});
