// T20 — Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ.
// Spec: docs/specs/T20.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

const loadConfig = () => import('../src/online/config.js');
const loadFriendsLogic = () => import('../src/online/logic/friends.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

async function setupTwoUsers() {
  const { createMemoryBackend } = await loadMemoryStore();
  const { createOnline } = await loadTransport();
  const be = createMemoryBackend();
  const a = createOnline({ store: be.client('uidA') });
  const b = createOnline({ store: be.client('uidB') });
  await a.profile.ensureProfile({ name: 'An Nhiên' });
  await b.profile.ensureProfile({ name: 'Minh Khang' });
  return { be, a, b };
}

describe('T20 · Logic thuần friends', () => {
  test('config.js bổ sung đường dẫn friendRequests, friendRequestsSent, friends, blocks, legacyFriends', async () => {
    const { paths } = await loadConfig();
    assert.equal(paths.friendRequests('to'), 'online/friendRequests/to');
    assert.equal(paths.friendRequests('to', 'from'), 'online/friendRequests/to/from');
    assert.equal(paths.friendRequestsSent('from'), 'online/friendRequestsSent/from');
    assert.equal(paths.friendRequestsSent('from', 'to'), 'online/friendRequestsSent/from/to');
    assert.equal(paths.friends('u1'), 'online/friends/u1');
    assert.equal(paths.friends('u1', 'u2'), 'online/friends/u1/u2');
    assert.equal(paths.blocks('u1'), 'online/blocks/u1');
    assert.equal(paths.blocks('u1', 'u2'), 'online/blocks/u1/u2');
    assert.equal(paths.legacyFriends('u1'), 'friends/u1');
  });

  test('Ca 1: pairId sắp tăng dần hai UID nối bằng dấu gạch dưới', async () => {
    const { pairId } = await loadFriendsLogic();
    assert.equal(pairId('b', 'a'), 'a_b');
    assert.equal(pairId('a', 'b'), 'a_b');
    assert.equal(pairId('uid2', 'uid10'), 'uid10_uid2');
  });

  test('Ca 2: friendAction xử lý đủ 6 nhánh self, already_friends, blocked, pending, accept, send', async () => {
    const { friendAction, MAX_PENDING_SENT } = await loadFriendsLogic();
    assert.equal(MAX_PENDING_SENT, 20);

    const empty = { friends: {}, blocks: {}, incoming: {}, outgoing: {} };

    assert.deepEqual(
      friendAction({ me: 'a', target: 'a', ...empty }),
      { ok: false, action: null, reason: 'self' }
    );
    assert.deepEqual(
      friendAction({ me: 'a', target: 'b', ...empty, friends: { b: { since: 1 } } }),
      { ok: false, action: null, reason: 'already_friends' }
    );
    assert.deepEqual(
      friendAction({ me: 'a', target: 'b', ...empty, blocks: { b: { at: 1 } } }),
      { ok: false, action: null, reason: 'blocked' }
    );
    assert.deepEqual(
      friendAction({ me: 'a', target: 'b', ...empty, outgoing: { b: { at: 1 } } }),
      { ok: false, action: null, reason: 'pending' }
    );
    assert.deepEqual(
      friendAction({ me: 'a', target: 'b', ...empty, incoming: { b: { name: 'B', at: 1 } } }),
      { ok: true, action: 'accept', reason: null }
    );
    assert.deepEqual(
      friendAction({ me: 'a', target: 'b', ...empty }),
      { ok: true, action: 'send', reason: null }
    );
  });

  test('Ca 3: pickLegacyFriends chỉ lấy quan hệ hai chiều, loại người đã chặn hoặc đã là bạn online', async () => {
    const { pickLegacyFriends } = await loadFriendsLogic();

    assert.deepEqual(
      pickLegacyFriends(
        'me',
        { x: {}, y: {}, z: {} },
        { x: { me: {} }, y: {}, z: null },
        { friends: {}, blocks: {} }
      ),
      ['x']
    );

    assert.deepEqual(
      pickLegacyFriends(
        'me',
        { x: {}, y: {}, z: {} },
        { x: { me: {} }, y: {}, z: null },
        { friends: {}, blocks: { x: { at: 1 } } }
      ),
      []
    );

    assert.deepEqual(
      pickLegacyFriends(
        'me',
        { b: {}, a: {}, me: {} },
        { b: { me: {} }, a: { me: {} }, me: { me: {} } },
        { friends: { b: { since: 1 } }, blocks: {} }
      ),
      ['a']
    );
  });

  test('Ca 4: sortFriends xếp playing → online → offline, cùng trạng thái theo tên không dấu', async () => {
    const { sortFriends } = await loadFriendsLogic();

    const list = [
      { uid: '1', name: 'Đức', status: 'online' },
      { uid: '2', name: 'Bình', status: 'offline' },
      { uid: '3', name: 'Châu', status: 'playing' },
      { uid: '4', name: 'Ân Hải', status: 'online' },
      { uid: '5', name: 'An Nhiên', status: 'playing' },
      { uid: '6', name: 'Ánh', status: 'offline' },
    ];

    const sorted = sortFriends(list);
    assert.deepEqual(
      sorted.map((x) => x.uid),
      ['5', '3', '4', '1', '6', '2']
    );
  });
});

describe('T20 · friendsService qua memoryStore (2 client)', () => {
  test('Ca 5 & Ca 6: gửi lời mời → ghi request + sent; chấp nhận → tạo bạn hai chiều và xóa lời mời', async () => {
    const { be, a, b } = await setupTwoUsers();

    const sendRes = await a.friends.send('uidB');
    assert.equal(sendRes, 'sent');
    assert.equal(be.dump('online/friendRequests/uidB/uidA')?.name, 'An Nhiên');
    assert.equal(typeof be.dump('online/friendRequests/uidB/uidA')?.at, 'number');
    assert.equal(typeof be.dump('online/friendRequestsSent/uidA/uidB')?.at, 'number');

    // Gửi lặp bị từ chối pending; tự gửi mình bị từ chối self
    await assert.rejects(() => a.friends.send('uidB'), /pending/);
    await assert.rejects(() => a.friends.send('uidA'), /self/);

    await b.friends.accept('uidA');
    assert.equal(typeof be.dump('online/friends/uidA/uidB')?.since, 'number');
    assert.equal(typeof be.dump('online/friends/uidB/uidA')?.since, 'number');
    assert.equal(be.dump('online/friendRequests/uidB/uidA'), undefined);
    assert.equal(be.dump('online/friendRequestsSent/uidA/uidB'), undefined);

    await assert.rejects(() => a.friends.send('uidB'), /already_friends/);
  });

  test('Ca 7: B send(A) khi A đã gửi B trước → trả accepted và thành bạn ngay', async () => {
    const { be, a, b } = await setupTwoUsers();

    assert.equal(await a.friends.send('uidB'), 'sent');
    assert.equal(await b.friends.send('uidA'), 'accepted');

    assert.ok(be.dump('online/friends/uidA/uidB'));
    assert.ok(be.dump('online/friends/uidB/uidA'));
    assert.equal(be.dump('online/friendRequests/uidB/uidA'), undefined);
    assert.equal(be.dump('online/friendRequestsSent/uidA/uidB'), undefined);
  });

  test('Ca 8: decline xóa lời mời đến; cancel hủy lời mời đã gửi', async () => {
    const { be, a, b } = await setupTwoUsers();

    await a.friends.send('uidB');
    await b.friends.decline('uidA');
    assert.equal(be.dump('online/friendRequests/uidB/uidA'), undefined);
    assert.equal(be.dump('online/friendRequestsSent/uidA/uidB'), undefined);
    assert.equal(be.dump('online/friends/uidA/uidB'), undefined);

    await a.friends.send('uidB');
    await a.friends.cancel('uidB');
    assert.equal(be.dump('online/friendRequests/uidB/uidA'), undefined);
    assert.equal(be.dump('online/friendRequestsSent/uidA/uidB'), undefined);
  });

  test('Ca 9: remove xóa quan hệ bạn bè ở cả hai chiều', async () => {
    const { be, a, b } = await setupTwoUsers();

    await a.friends.send('uidB');
    await b.friends.accept('uidA');
    assert.ok(be.dump('online/friends/uidA/uidB'));
    assert.ok(be.dump('online/friends/uidB/uidA'));

    await a.friends.remove('uidB');
    assert.equal(be.dump('online/friends/uidA/uidB'), undefined);
    assert.equal(be.dump('online/friends/uidB/uidA'), undefined);
  });

  test('Ca 10: block xóa bạn + mọi lời mời, ghi blocks; watch của người chặn lọc bỏ incoming từ người bị chặn; unblock mở lại', async () => {
    const { be, a, b } = await setupTwoUsers();

    await a.friends.send('uidB');
    await b.friends.accept('uidA');
    // Giả lập có thêm lời mời sót để đảm bảo block dọn sạch cả bạn và lời mời hai chiều
    be.seed('online/friendRequests/uidB/uidA', { name: 'An Nhiên', at: 1 });
    be.seed('online/friendRequestsSent/uidA/uidB', { at: 1 });

    let bState = null;
    const unsub = b.friends.watch((st) => { bState = st; });
    await be.flush();

    await b.friends.block('uidA');
    await be.flush();

    assert.equal(be.dump('online/friends/uidA/uidB'), undefined);
    assert.equal(be.dump('online/friends/uidB/uidA'), undefined);
    assert.equal(be.dump('online/friendRequests/uidB/uidA'), undefined);
    assert.equal(be.dump('online/friendRequestsSent/uidA/uidB'), undefined);
    assert.equal(typeof be.dump('online/blocks/uidB/uidA')?.at, 'number');

    // B tự gửi lại A khi đang chặn A → bị từ chối blocked
    await assert.rejects(() => b.friends.send('uidA'), /blocked/);

    // A gửi lại B: memoryStore không chạy RTDB security rules nên ghi vẫn thành công (rules thật sẽ chặn),
    // nhưng watch của B PHẢI lọc bỏ người trong blocks khỏi incoming.
    await a.friends.send('uidB');
    await be.flush();
    assert.ok(be.dump('online/friendRequests/uidB/uidA'));
    assert.equal(bState.incoming.uidA, undefined, 'watch của B không được hiện lời mời từ uidA đang bị chặn');

    await b.friends.unblock('uidA');
    await be.flush();
    assert.equal(be.dump('online/blocks/uidB/uidA'), undefined);
    unsub();
  });

  test('Ca 11: send khi đã có 20 lời mời đi (MAX_PENDING_SENT) reject too_many_pending', async () => {
    const { be, a } = await setupTwoUsers();

    const twenty = {};
    for (let i = 1; i <= 20; i += 1) {
      twenty[`target${i}`] = { at: 1_700_000_000_000 + i };
    }
    be.seed('online/friendRequestsSent/uidA', twenty);

    await assert.rejects(() => a.friends.send('uidB'), /too_many_pending/);
  });

  test('Ca 12: importLegacy chỉ nhập bạn hai chiều, giữ nguyên nhánh cũ và bỏ qua lỗi đọc 1 người', async () => {
    const { be, a } = await setupTwoUsers();

    be.seed('friends/uidA', { uidB: { name: 'b' }, uidC: { name: 'c' } });
    be.seed('friends/uidB', { uidA: { name: 'a' } });

    const imported = await a.friends.importLegacy();
    assert.deepEqual(imported, ['uidB']);
    assert.ok(be.dump('online/friends/uidA/uidB'));
    assert.ok(be.dump('online/friends/uidB/uidA'));
    assert.equal(be.dump('online/friends/uidA/uidC'), undefined);

    // Không ghi đè hay xóa nhánh bạn bè cũ
    assert.deepEqual(be.dump('friends/uidA'), { uidB: { name: 'b' }, uidC: { name: 'c' } });
    assert.deepEqual(be.dump('friends/uidB'), { uidA: { name: 'a' } });

    // Gọi lại lần 2 không nhập trùng
    assert.deepEqual(await a.friends.importLegacy(), []);

    // Lỗi quyền đọc của 1 người (uidD) không làm hỏng nhập người hợp lệ (uidE)
    const { createOnline } = await loadTransport();
    be.seed('friends/uidA/uidD', { name: 'd' });
    be.seed('friends/uidA/uidE', { name: 'e' });
    be.seed('friends/uidE', { uidA: { name: 'a' } });
    const rawA = be.client('uidA');
    const partialA = createOnline({
      store: {
        ...rawA,
        get: (p, q) => {
          if (p === 'friends/uidD') return Promise.reject(new Error('permission_denied'));
          return rawA.get(p, q);
        },
      },
    });
    assert.deepEqual(await partialA.friends.importLegacy(), ['uidE']);
  });

  test('Ca 13: watch phát lại state mới khi có lời mời mới và dừng sau khi hủy đăng ký', async () => {
    const { be, a, b } = await setupTwoUsers();

    const snapshots = [];
    const unsub = b.friends.watch((st) => snapshots.push(st));
    await be.flush();
    assert.ok(snapshots.length >= 1);
    assert.equal(snapshots[snapshots.length - 1].incoming.uidA, undefined);

    await a.friends.send('uidB');
    await be.flush();
    assert.equal(snapshots[snapshots.length - 1].incoming.uidA?.name, 'An Nhiên');

    const countBeforeUnsub = snapshots.length;
    unsub();
    await a.friends.cancel('uidB');
    await be.flush();
    assert.equal(snapshots.length, countBeforeUnsub);
  });
});

describe('T20 · Kiểm tra tĩnh rules kết bạn & chặn', () => {
  test('Ca 14: database.rules.json có nhánh friends, blocks, friendRequests (kiểm online/blocks/), friendRequestsSent', () => {
    const rulesPath = path.join(REPO_ROOT, 'database.rules.json');
    assert.equal(fs.existsSync(rulesPath), true, 'thiếu file database.rules.json');
    const json = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
    const online = json.rules?.online;
    assert.ok(online, 'thiếu nhánh rules.online');

    // online.friends.$uid.$f
    const fUidKey = Object.keys(online.friends || {}).find((k) => k.startsWith('$'));
    assert.ok(fUidKey, 'thiếu nhánh online.friends.$uid');
    const fPeerKey = Object.keys(online.friends[fUidKey] || {}).find((k) => k.startsWith('$'));
    assert.ok(fPeerKey, 'thiếu nhánh online.friends.$uid.$f');

    // online.blocks.$uid
    const bUidKey = Object.keys(online.blocks || {}).find((k) => k.startsWith('$'));
    assert.ok(bUidKey, 'thiếu nhánh online.blocks.$uid');

    // online.friendRequests.$to.$from[.write] chứa online/blocks/
    const toKey = Object.keys(online.friendRequests || {}).find((k) => k.startsWith('$'));
    assert.ok(toKey, 'thiếu nhánh online.friendRequests.$to');
    const fromKey = Object.keys(online.friendRequests[toKey] || {}).find((k) => k.startsWith('$'));
    assert.ok(fromKey, 'thiếu nhánh online.friendRequests.$to.$from');
    const reqWrite = online.friendRequests[toKey][fromKey]?.['.write'];
    assert.equal(typeof reqWrite, 'string');
    assert.ok(reqWrite.includes('online/blocks/'), '.write của friendRequests phải kiểm tra online/blocks/');

    // online.friendRequestsSent.$from.$to
    const sentFromKey = Object.keys(online.friendRequestsSent || {}).find((k) => k.startsWith('$'));
    assert.ok(sentFromKey, 'thiếu nhánh online.friendRequestsSent.$from');
    const sentToKey = Object.keys(online.friendRequestsSent[sentFromKey] || {}).find((k) => k.startsWith('$'));
    assert.ok(sentToKey, 'thiếu nhánh online.friendRequestsSent.$from.$to');
  });
});
