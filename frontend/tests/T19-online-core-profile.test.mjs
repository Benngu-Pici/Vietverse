// T19 — Lớp giao tiếp online (store + transport), hồ sơ công khai & mã bạn.
// Spec: docs/specs/T19.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const ONLINE_DIR = path.resolve(__dirname, '../src/online');

const loadConfig = () => import('../src/online/config.js');
const loadFriendCode = () => import('../src/online/logic/friendCode.js');
const loadNames = () => import('../src/online/logic/names.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

describe('T19 · Config & logic thuần', () => {
  test('config.js xuất đủ hằng số và paths nền tảng', async () => {
    const cfg = await loadConfig();
    assert.equal(cfg.ONLINE_ROOT, 'online');
    assert.equal(cfg.ONLINE_ENABLED_KEY, 'vv_online_enabled');
    assert.deepEqual(cfg.DEFAULT_ONLINE_CONFIG, {
      enabled: true,
      maxRoomSize: 8,
      positionHz: 4,
      maxRooms: 10,
      chatHistory: 30,
    });
    assert.equal(cfg.NAME_MIN, 2);
    assert.equal(cfg.NAME_MAX, 24);
    assert.equal(cfg.FRIEND_CODE_LENGTH, 6);
    assert.equal(cfg.FRIEND_CODE_ALPHABET, '23456789ABCDEFGHJKMNPQRSTUVWXYZ');
    assert.equal(cfg.FRIEND_CODE_PREFIX, 'VV-');
    assert.equal(cfg.PROFILE_SEARCH_LIMIT, 10);
    assert.equal(cfg.paths.config(), 'online/config');
    assert.equal(cfg.paths.profiles(), 'online/profiles');
    assert.equal(cfg.paths.profile('u1'), 'online/profiles/u1');
    assert.equal(cfg.paths.friendCode('ABC234'), 'online/friendCodes/ABC234');
  });

  test('Ca 1: generateFriendCode tất định và 1000 mã ngẫu nhiên đều hợp lệ', async () => {
    const { generateFriendCode, isValidFriendCode } = await loadFriendCode();
    assert.equal(generateFriendCode(() => 0), '222222');
    for (let i = 0; i < 1000; i += 1) {
      const code = generateFriendCode(Math.random);
      assert.equal(code.length, 6);
      assert.equal(isValidFriendCode(code), true, `mã không hợp lệ: ${code}`);
    }
  });

  test('Ca 2: normalizeFriendCode & formatFriendCode xử lý khoảng trắng, tiền tố VV và ký tự cấm', async () => {
    const { normalizeFriendCode, formatFriendCode, isValidFriendCode } = await loadFriendCode();
    assert.equal(normalizeFriendCode(' vv-abc234 '), 'ABC234');
    assert.equal(normalizeFriendCode('abc 234'), 'ABC234');
    assert.equal(normalizeFriendCode('vv 234567'), '234567');
    assert.equal(normalizeFriendCode('VV2345'), 'VV2345'); // không bỏ VV nếu không có '-' hoặc khoảng trắng theo sau
    assert.equal(normalizeFriendCode('ABC23O'), null); // chữ O bị loại
    assert.equal(normalizeFriendCode('ABC230'), null); // số 0 bị loại
    assert.equal(normalizeFriendCode('ABC231'), null); // số 1 bị loại
    assert.equal(normalizeFriendCode('ABC23I'), null); // chữ I bị loại
    assert.equal(normalizeFriendCode('ABC23L'), null); // chữ L bị loại
    assert.equal(normalizeFriendCode('ABC23'), null); // thiếu ký tự
    assert.equal(normalizeFriendCode(''), null);
    assert.equal(normalizeFriendCode(null), null);
    assert.equal(isValidFriendCode('ABC234'), true);
    assert.equal(isValidFriendCode('ABC23O'), false);
    assert.equal(formatFriendCode('ABC234'), 'VV-ABC234');
  });

  test('Ca 3: nameKey bỏ dấu tiếng Việt, đ→d, gộp khoảng trắng và cắt NAME_MAX', async () => {
    const { nameKey } = await loadNames();
    assert.equal(nameKey('  Đặng   Thùy Linh '), 'dang thuy linh');
    assert.equal(nameKey('ĐỨC'), 'duc');
    assert.equal(nameKey('Ân Hải'), 'an hai');
    assert.equal(nameKey('a'.repeat(40)).length, 24);
  });

  test('Ca 4: sanitizeDisplayName lọc ký tự cấm, kiểm tra độ dài tối thiểu và cắt 24 ký tự', async () => {
    const { sanitizeDisplayName } = await loadNames();

    const shortRes = sanitizeDisplayName('a');
    assert.equal(shortRes.ok, false);
    assert.equal(shortRes.reason, 'too_short');

    const emptyRes = sanitizeDisplayName('   ');
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.reason, 'empty');

    assert.deepEqual(sanitizeDisplayName('An$Nhiên/'), { ok: true, value: 'AnNhiên' });
    assert.deepEqual(sanitizeDisplayName('  An.#$[B]  \x00\x1f  '), { ok: true, value: 'AnB' });

    const longRes = sanitizeDisplayName('N'.repeat(40));
    assert.equal(longRes.ok, true);
    assert.equal(longRes.value.length, 24);
  });

  test('Ca 5: publicAvatar rút gọn look hợp lệ, giới hạn 12 khóa và mặc định color blue', async () => {
    const { publicAvatar } = await loadNames();
    assert.deepEqual(
      publicAvatar({ look: { a: 'x', n: 5, long: 'y'.repeat(40) } }),
      { color: 'blue', look: { a: 'x' } }
    );
    assert.deepEqual(publicAvatar({}), { color: 'blue', look: null });
    assert.deepEqual(publicAvatar({ color: 'red', look: { bad: 123 } }), { color: 'red', look: null });

    const many = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`k${i}`, `v${i}`]));
    const trimmed = publicAvatar({ color: 'green', look: many });
    assert.equal(trimmed.color, 'green');
    assert.equal(Object.keys(trimmed.look).length, 12);
  });
});

describe('T19 · memoryStore & profileService', () => {
  test('Ca 6: ensureProfile tạo hồ sơ mới, sinh mã bạn và đăng ký friendCodes', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const { isValidFriendCode } = await loadFriendCode();

    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const profile = await a.profile.ensureProfile({ name: 'An Nhiên' });

    assert.equal(profile.uid, 'uidA');
    assert.equal(profile.name, 'An Nhiên');
    assert.equal(profile.nameKey, 'an nhien');
    assert.equal(isValidFriendCode(profile.friendCode), true);
    assert.equal(be.dump(`online/friendCodes/${profile.friendCode}`), 'uidA');
    assert.equal(typeof profile.createdAt, 'number');
    assert.equal(typeof profile.updatedAt, 'number');
    assert.equal(profile.avatar.color, 'blue');
  });

  test('Ca 6b: ensureProfile với tên không hợp lệ tự rơi về "Nhà Khám Phá"', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const profile = await a.profile.ensureProfile({ name: '!' });
    assert.equal(profile.name, 'Nhà Khám Phá');
    assert.equal(profile.nameKey, 'nha kham pha');
  });

  test('Ca 7: gọi ensureProfile lần 2 cùng dữ liệu không ghi lại và giữ friendCode + createdAt + updatedAt', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const rawStore = be.client('uidA');
    let writeCount = 0;
    const store = {
      ...rawStore,
      set: (...args) => { writeCount += 1; return rawStore.set(...args); },
      update: (...args) => { writeCount += 1; return rawStore.update(...args); },
    };
    const a = createOnline({ store });

    const p1 = await a.profile.ensureProfile({ name: 'An Nhiên', color: 'red' });
    writeCount = 0;
    be.advance(1000);
    const p2 = await a.profile.ensureProfile({ name: 'An Nhiên', color: 'red' });

    assert.equal(p2.friendCode, p1.friendCode);
    assert.equal(p2.createdAt, p1.createdAt);
    assert.equal(p2.updatedAt, p1.updatedAt);
    assert.equal(writeCount, 0);
  });

  test('Ca 8: xử lý mã bạn trùng qua transaction và ném friend_code_exhausted khi hết lượt', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const { isValidFriendCode } = await loadFriendCode();

    const be = createMemoryBackend();
    be.seed('online/friendCodes/222222', 'uidX');

    let calls = 0;
    const rand = () => (calls++ < 6 ? 0 : 0.5);
    const a = createOnline({ store: be.client('uidA'), config: { rand } });
    const p = await a.profile.ensureProfile({ name: 'An Nhiên' }, { rand });

    assert.notEqual(p.friendCode, '222222');
    assert.equal(isValidFriendCode(p.friendCode), true);
    assert.equal(be.dump('online/friendCodes/222222'), 'uidX');
    assert.equal(be.dump(`online/friendCodes/${p.friendCode}`), 'uidA');

    // Hết 5 lượt thử đều trùng → friend_code_exhausted
    const alwaysZero = () => 0;
    const b = createOnline({ store: be.client('uidB'), config: { rand: alwaysZero } });
    await assert.rejects(
      () => b.profile.ensureProfile({ name: 'Minh Khang' }, { rand: alwaysZero }),
      /friend_code_exhausted/
    );
  });

  test('Ca 9: findByCode chuẩn hóa tiền tố VV- và không gọi store khi mã không hợp lệ', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const pA = await a.profile.ensureProfile({ name: 'An Nhiên' });

    const rawStoreB = be.client('uidB');
    let getCalls = 0;
    const storeB = {
      ...rawStoreB,
      get: (...args) => { getCalls += 1; return rawStoreB.get(...args); },
    };
    const b = createOnline({ store: storeB });

    const found = await b.profile.findByCode(`vv-${pA.friendCode.toLowerCase()}`);
    assert.ok(found);
    assert.equal(found.uid, 'uidA');
    assert.equal(found.name, 'An Nhiên');

    getCalls = 0;
    assert.equal(await b.profile.findByCode('xx'), null);
    assert.equal(getCalls, 0);
  });

  test('Ca 10: searchByName tìm theo nameKey không dấu, bỏ chính mình và trả [] khi query < 2 ký tự', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });
    const c = createOnline({ store: be.client('uidC') });
    const d = createOnline({ store: be.client('uidD') });

    await a.profile.ensureProfile({ name: 'An Nhiên' });
    await b.profile.ensureProfile({ name: 'An Tường' });
    await c.profile.ensureProfile({ name: 'Ân Hải' });
    await d.profile.ensureProfile({ name: 'Bình' });

    const results = await b.profile.searchByName('an');
    assert.equal(results.length, 2);
    assert.deepEqual(results.map((p) => p.uid).sort(), ['uidA', 'uidC']);
    assert.equal(results.some((p) => p.uid === 'uidB'), false);

    assert.deepEqual(await b.profile.searchByName('a'), []);
  });

  test('Ca 11: ensureProfile từ khách (uid=null) reject not_signed_in; updateName kiểm tra tên hợp lệ', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();

    const be = createMemoryBackend();
    const guest = createOnline({ store: be.client(null) });
    await assert.rejects(() => guest.profile.ensureProfile({ name: 'Khách' }), /not_signed_in/);

    const a = createOnline({ store: be.client('uidA') });
    await a.profile.ensureProfile({ name: 'An Nhiên' });
    await assert.rejects(() => a.profile.updateName('a'), /invalid_name/);

    be.advance(500);
    const updated = await a.profile.updateName('Hải Đăng');
    assert.equal(updated.name, 'Hải Đăng');
    assert.equal(updated.nameKey, 'hai dang');
  });

  test('Ca 12: memoryStore hỗ trợ onDisconnectSet, disconnect/reconnect, subscribe và subscribeChildren', async () => {
    const { createMemoryBackend } = await loadMemoryStore();

    const be = createMemoryBackend();
    const s1 = be.client('uidA');
    const s2 = be.client('uidB');

    const observed = [];
    const unsub = s2.subscribe('online/test/val', (v) => observed.push(v));
    await be.flush();
    assert.equal(observed[observed.length - 1], null);

    await s1.set('online/test/val', { x: 1, ts: s1.serverTimestamp() });
    await be.flush();
    assert.equal(observed[observed.length - 1].x, 1);
    assert.equal(typeof observed[observed.length - 1].ts, 'number');

    await s1.onDisconnectSet('online/test/val', null);
    await s1.disconnect();
    await be.flush();
    assert.equal(be.dump('online/test/val'), undefined);
    assert.equal(observed[observed.length - 1], null);

    // Sau disconnect mọi ghi bị từ chối với Error('offline')
    await assert.rejects(() => s1.set('online/test/other', 1), /offline/);

    await s1.reconnect();
    await s1.set('online/test/after', 'ok');
    assert.equal(be.dump('online/test/after'), 'ok');
    unsub();

    // Kiểm tra subscribeChildren & push keys tăng dần
    const events = [];
    const unsubCh = s2.subscribeChildren('online/test/list', (e) => events.push(e));
    await be.flush();
    const k1 = await s1.push('online/test/list', { n: 1 });
    be.advance(5);
    const k2 = await s1.push('online/test/list', { n: 2 });
    await be.flush();
    assert.equal(k1.length, 20);
    assert.ok(k1 < k2, `push key phải tăng dần theo thời gian (${k1} < ${k2})`);
    assert.ok(events.some((e) => e.type === 'added' && e.key === k1 && e.value.n === 1));
    assert.ok(events.some((e) => e.type === 'added' && e.key === k2 && e.value.n === 2));
    unsubCh();
  });
});

describe('T19 · Kiểm tra tĩnh (rules & tách lớp logic)', () => {
  test('Ca 13: database.rules.json hợp lệ, có indexOn nameKey và khóa ghi online/config', () => {
    const rulesPath = path.join(REPO_ROOT, 'database.rules.json');
    assert.equal(fs.existsSync(rulesPath), true, 'thiếu file database.rules.json ở gốc repo');
    const json = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
    assert.ok(json.rules?.online, 'thiếu nhánh rules.online');
    assert.equal(json.rules.online.config?.['.write'], false);
    const indexOn = json.rules.online.profiles?.['.indexOn'];
    assert.ok(
      Array.isArray(indexOn) ? indexOn.includes('nameKey') : indexOn === 'nameKey',
      'online.profiles[.indexOn] phải chứa nameKey'
    );
    assert.ok(json.rules.online.friendCodes, 'thiếu nhánh online.friendCodes');
  });

  test('Ca 14: không file nào trong online/logic/ import firebase, react hoặc three', () => {
    const logicDir = path.join(ONLINE_DIR, 'logic');
    assert.equal(fs.existsSync(logicDir), true, 'thiếu thư mục frontend/src/online/logic');
    const files = fs.readdirSync(logicDir).filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));
    assert.ok(files.length > 0, 'frontend/src/online/logic chưa có file logic nào');
    for (const file of files) {
      const src = fs.readFileSync(path.join(logicDir, file), 'utf8');
      assert.doesNotMatch(src, /from\s+['"]firebase/, `${file} không được import firebase`);
      assert.doesNotMatch(src, /from\s+['"]react/, `${file} không được import react`);
      assert.doesNotMatch(src, /from\s+['"]three/, `${file} không được import three`);
    }
  });
});
