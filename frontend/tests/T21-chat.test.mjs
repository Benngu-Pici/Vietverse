// T21 — Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo.
// Spec: docs/specs/T21.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGIONS } from '../src/game/world/terrain.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

const loadConfig = () => import('../src/online/config.js');
const loadBannedWords = () => import('../src/online/logic/bannedWords.js');
const loadChatFilter = () => import('../src/online/logic/chatFilter.js');
const loadRateLimit = () => import('../src/online/logic/rateLimit.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

async function setupTwoUsers() {
  const { createMemoryBackend } = await loadMemoryStore();
  const { createOnline } = await loadTransport();
  const be = createMemoryBackend();
  const sA = be.client('uidA');
  const sB = be.client('uidB');
  const a = createOnline({ store: sA });
  const b = createOnline({ store: sB });
  await a.profile.ensureProfile({ name: 'An Nhiên' });
  await b.profile.ensureProfile({ name: 'Minh Khang' });
  return { be, sA, sB, a, b };
}

describe('T21 · Config & logic thuần chat', () => {
  test('config.js bổ sung hằng số chat và path builders đúng schema', async () => {
    const cfg = await loadConfig();
    assert.equal(cfg.CHAT_MAX_LEN, 240);
    assert.equal(cfg.CHAT_MIN_INTERVAL_MS, 2000);
    assert.equal(cfg.CHAT_PER_MINUTE, 20);
    assert.deepEqual(
      cfg.REGION_IDS,
      REGIONS.map((r) => r.id)
    );
    assert.equal(cfg.REGION_RETENTION_MS, 24 * 3600 * 1000);
    assert.equal(cfg.DM_RETENTION_MS, 30 * 24 * 3600 * 1000);
    assert.deepEqual(cfg.REPORT_REASONS, ['spam', 'harass', 'inappropriate', 'other']);

    const { paths } = cfg;
    assert.equal(paths.regionChat('lang'), 'online/chat/region/lang');
    assert.equal(paths.regionChat('lang', 'm1'), 'online/chat/region/lang/m1');
    assert.equal(paths.dm('a_b'), 'online/dm/a_b');
    assert.equal(paths.dm('a_b', 'm1'), 'online/dm/a_b/m1');
    assert.equal(paths.dmIndex('u1'), 'online/dmIndex/u1');
    assert.equal(paths.dmIndex('u1', 'u2'), 'online/dmIndex/u1/u2');
    assert.equal(paths.dmRead('u1'), 'online/dmRead/u1');
    assert.equal(paths.dmRead('u1', 'u2'), 'online/dmRead/u1/u2');
    assert.ok(
      paths.chatMeta('u1') === 'online/chatMeta/u1'
        || paths.chatMeta('u1') === 'online/chatMeta/u1/lastMessageAt',
      `paths.chatMeta không hợp lệ: ${paths.chatMeta('u1')}`
    );
    assert.equal(paths.reports('u1'), 'online/reports/u1');
    assert.equal(paths.reports('u1', 'r1'), 'online/reports/u1/r1');
    assert.equal(paths.admins('u1'), 'online/admins/u1');
  });

  test('bannedWords.js xuất BANNED_EXACT & BANNED_ASCII đúng quy tắc không trùng từ thường', async () => {
    const { BANNED_EXACT, BANNED_ASCII } = await loadBannedWords();
    assert.equal(Array.isArray(BANNED_EXACT), true);
    assert.equal(Array.isArray(BANNED_ASCII), true);
    assert.ok(BANNED_EXACT.length > 0, 'BANNED_EXACT không được rỗng');
    assert.ok(BANNED_ASCII.length > 0, 'BANNED_ASCII không được rỗng');
    // Spec: KHÔNG đưa từ không dấu trùng từ thường ('cac', 'deo') vào BANNED_ASCII
    assert.equal(BANNED_ASCII.includes('cac'), false);
    assert.equal(BANNED_ASCII.includes('deo'), false);
  });

  test('Ca 1: sanitizeChatText bỏ ký tự điều khiển, gộp khoảng trắng, trim và cắt 240 ký tự', async () => {
    const { sanitizeChatText } = await loadChatFilter();
    assert.equal(sanitizeChatText('  xin   chào \u0007 '), 'xin chào');
    assert.equal(sanitizeChatText('a'.repeat(300)).length, 240);
    assert.equal(sanitizeChatText('a'.repeat(300)), 'a'.repeat(240));
    assert.equal(sanitizeChatText('   \t\n\u0000\u001f  '), '');
    assert.equal(sanitizeChatText(''), '');
  });

  test('Ca 2 & Ca 3: foldChar & filterChatText che nguyên từ có/không dấu, giữ nguyên độ dài', async () => {
    const { foldChar, filterChatText } = await loadChatFilter();

    assert.equal(foldChar('đ'), 'd');
    assert.equal(foldChar('Đ'), 'd');
    assert.equal(foldChar('ệ'), 'e');
    assert.equal(foldChar('Ă'), 'a');
    assert.equal(foldChar('a'), 'a');

    assert.deepEqual(filterChatText('đm mày'), { text: '** mày', flagged: true });
    assert.deepEqual(filterChatText('các bạn ơi'), { text: 'các bạn ơi', flagged: false });
    assert.deepEqual(filterChatText('đeo nhẫn đẹp'), { text: 'đeo nhẫn đẹp', flagged: false });
    assert.deepEqual(filterChatText('ĐỊT'), { text: '***', flagged: true });
    assert.deepEqual(filterChatText('vclll'), { text: 'vclll', flagged: false });
    assert.deepEqual(filterChatText('đm!'), { text: '**!', flagged: true });

    // Danh sách tùy chỉnh
    assert.deepEqual(
      filterChatText('chào xau_xa nhé', { exact: [], ascii: ['xau_xa'] }),
      { text: 'chào ****** nhé', flagged: true }
    );

    // Ca 3: Độ dài đầu ra luôn bằng đầu vào
    const samples = [
      '',
      'Xin chào Bến Vạn Sắc!',
      'đm mày vcl ĐỊT ở đây',
      'các bạn ơi vclll không bị che',
      'Thử dấu: ắ ặ ẳ ẵ ằ Đ ệ ộ ữ ỷ',
    ];
    for (const s of samples) {
      const out = filterChatText(s);
      assert.equal(out.text.length, s.length, `độ dài lệch với chuỗi "${s}"`);
    }
  });

  test('Ca 4: createRateLimiter kiểm khoảng cách tối thiểu 2 s và giới hạn 20 tin / phút', async () => {
    const { createRateLimiter } = await loadRateLimit();

    const rl1 = createRateLimiter({ minIntervalMs: 2000, perMinute: 20 });
    assert.deepEqual(rl1.check(0), { ok: true, retryInMs: 0 });
    rl1.record(0);
    assert.deepEqual(rl1.check(1500), { ok: false, retryInMs: 500 });
    assert.deepEqual(rl1.check(2000), { ok: true, retryInMs: 0 });

    // Bộ mới: 20 lần tại t = 0, 2500, ..., 47500
    const rl2 = createRateLimiter({ minIntervalMs: 2000, perMinute: 20 });
    for (let i = 0; i < 20; i += 1) {
      const t = i * 2500;
      assert.equal(rl2.check(t).ok, true, `lần ${i} tại t=${t} phải ok`);
      rl2.record(t);
    }
    assert.deepEqual(rl2.check(50000), { ok: false, retryInMs: 10000 });
    assert.deepEqual(rl2.check(48000), { ok: false, retryInMs: 12000 });
    assert.deepEqual(rl2.check(60000), { ok: true, retryInMs: 0 });
  });

  test('Ca 5: selectVisible bỏ người bị chặn, sắp theo at tăng và giữ tối đa limit tin cuối', async () => {
    const { selectVisible } = await loadChatFilter();

    const raw = [];
    for (let i = 1; i <= 35; i += 1) {
      raw.push({ id: `m${i}`, from: 'uidGood', text: `tin ${i}`, at: i * 1000 });
    }
    raw.push({ id: 'bad1', from: 'uidBad', text: 'spam', at: 36000 });
    raw.push({ id: 'bad2', from: 'uidBad', text: 'spam 2', at: 500 });
    // Đảo thứ tự đầu vào để kiểm tra sắp xếp tăng dần
    const shuffled = [...raw].reverse();

    const visible = selectVisible(shuffled, { blocks: { uidBad: { at: 1 } } });
    assert.equal(visible.length, 30);
    assert.equal(visible.some((m) => m.from === 'uidBad'), false);
    assert.equal(visible[0].id, 'm6');
    assert.equal(visible[29].id, 'm35');
    for (let i = 1; i < visible.length; i += 1) {
      assert.ok(visible[i].at >= visible[i - 1].at, 'phải sắp theo at tăng dần');
    }

    const top5 = selectVisible(shuffled, { blocks: { uidBad: true }, limit: 5 });
    assert.deepEqual(top5.map((m) => m.id), ['m31', 'm32', 'm33', 'm34', 'm35']);
  });
});

describe('T21 · chatService qua memoryStore', () => {
  test('Ca 6: sendRegion lưu tin với from, text đã lọc, at server và cập nhật chatMeta/lastMessageAt', async () => {
    const { be, a } = await setupTwoUsers();
    const expectedAt = be.client('uidA').now();

    const msg = await a.chat.sendRegion('lang', '  chào  đm  ', 'An');
    assert.equal(typeof msg.id, 'string');
    assert.equal(msg.from, 'uidA');
    assert.equal(msg.name, 'An');
    assert.equal(msg.text, 'chào **');
    assert.equal(msg.at, expectedAt);

    const saved = be.dump(`online/chat/region/lang/${msg.id}`);
    assert.equal(saved.from, 'uidA');
    assert.equal(saved.text, 'chào **');
    assert.equal(saved.at, expectedAt);
    assert.equal(be.dump('online/chatMeta/uidA/lastMessageAt'), expectedAt);

    // Khách chưa đăng nhập bị từ chối
    const { createOnline } = await loadTransport();
    const guest = createOnline({ store: be.client(null) });
    await assert.rejects(() => guest.chat.sendRegion('lang', 'chào', 'Khách'), /not_signed_in/);
  });

  test('Ca 7: gửi 2 tin liên tiếp bị reject too_fast kèm retryInMs > 0; sau 2000 ms gửi được', async () => {
    const { be, a } = await setupTwoUsers();

    await a.chat.sendRegion('lang', 'tin 1', 'An');
    let caught = null;
    try {
      await a.chat.sendRegion('lang', 'tin 2', 'An');
    } catch (err) {
      caught = err;
    }
    assert.ok(caught, 'gửi tin thứ 2 ngay lập tức phải bị từ chối');
    assert.match(caught.message, /too_fast/);
    assert.ok(typeof caught.retryInMs === 'number' && caught.retryInMs > 0, 'lỗi too_fast phải kèm retryInMs > 0');

    be.advance(2000);
    const msg2 = await a.chat.sendRegion('lang', 'tin 2', 'An');
    assert.equal(msg2.text, 'tin 2');
  });

  test('Ca 8: sendRegion vùng sai → invalid_region; nội dung rỗng → empty', async () => {
    const { a } = await setupTwoUsers();
    await assert.rejects(() => a.chat.sendRegion('xa-lo', 'xin chào', 'An'), /invalid_region/);
    await assert.rejects(() => a.chat.sendRegion('lang', '   \t\n ', 'An'), /empty/);
  });

  test('Ca 9: watchRegion nhận tin của A; khi B chặn A thì danh sách phát lại không còn tin của A', async () => {
    const { be, a, b } = await setupTwoUsers();

    let latest = [];
    const off = b.chat.watchRegion('lang', (msgs) => { latest = msgs; });
    await be.flush();

    await a.chat.sendRegion('lang', 'chào mọi người', 'An');
    await be.flush();
    assert.equal(latest.length, 1);
    assert.equal(latest[0].from, 'uidA');

    await b.friends.block('uidA');
    await be.flush();
    assert.equal(latest.some((m) => m.from === 'uidA'), false, 'tin của người bị chặn phải biến mất ngay');

    off();
  });

  test('Ca 10: DM yêu cầu là bạn, ghi tin + dmIndex 2 phía + chatMeta trong 1 update, markRead xóa unread', async () => {
    const { be, sA, a, b } = await setupTwoUsers();

    // Chưa là bạn → not_friends
    await assert.rejects(() => a.chat.sendDm('uidB', 'chào B'), /not_friends/);

    // Kết bạn hai chiều
    await a.friends.send('uidB');
    await b.friends.accept('uidA');
    await be.flush();

    let convsB = [];
    let dmMsgsB = [];
    const offConv = b.chat.watchConversations((list) => { convsB = list; });
    const offDm = b.chat.watchDm('uidA', (msgs) => { dmMsgsB = msgs; });
    await be.flush();

    // Spy đảm bảo sendDm ghi nguyên tử trong 1 lệnh update
    const origUpdate = sA.update.bind(sA);
    const updatePayloads = [];
    sA.update = async (u) => {
      updatePayloads.push(u);
      return origUpdate(u);
    };

    const longBody = 'Xin chào bạn ở Bến Vạn Sắc, hôm nay đi chèo thuyền qua Chợ Nổi nhé!';
    const sent = await a.chat.sendDm('uidB', longBody);
    await be.flush();

    assert.equal(updatePayloads.length, 1, 'sendDm phải ghi tin + dmIndex + chatMeta trong MỘT update');
    const keys = Object.keys(updatePayloads[0]);
    assert.ok(keys.some((k) => k.startsWith('online/dm/uidA_uidB/')), 'update phải gồm tin DM');
    assert.ok(keys.includes('online/dmIndex/uidA/uidB'), 'update phải gồm dmIndex của người gửi');
    assert.ok(keys.includes('online/dmIndex/uidB/uidA'), 'update phải gồm dmIndex của người nhận');
    assert.ok(keys.includes('online/chatMeta/uidA/lastMessageAt'), 'update phải gồm chatMeta');

    assert.equal(be.dump(`online/dm/uidA_uidB/${sent.id}`).text, longBody);
    assert.ok(be.dump('online/dmIndex/uidB/uidA').last.length <= 60, 'dmIndex.last phải ≤ 60 ký tự');

    assert.equal(dmMsgsB.length, 1);
    assert.equal(dmMsgsB[0].text, longBody);

    const convA = convsB.find((c) => c.uid === 'uidA');
    assert.ok(convA, 'B phải thấy hội thoại với uidA');
    assert.equal(convA.unread, true);

    await b.chat.markRead('uidA');
    await be.flush();
    const convAAfter = convsB.find((c) => c.uid === 'uidA');
    assert.equal(convAAfter.unread, false);

    offConv();
    offDm();
  });

  test('Ca 11: report lưu bản sao tin và kiểm tra reason hợp lệ', async () => {
    const { be, b } = await setupTwoUsers();
    const now = be.client('uidB').now();

    const reportId = await b.chat.report({
      target: 'uidA',
      channel: 'region:lang',
      messageId: 'm1',
      text: 'tin vi phạm mẫu',
      reason: 'spam',
      note: 'gửi lặp nhiều lần',
    });
    assert.equal(typeof reportId, 'string');
    const saved = be.dump(`online/reports/uidB/${reportId}`);
    assert.equal(saved.target, 'uidA');
    assert.equal(saved.channel, 'region:lang');
    assert.equal(saved.messageId, 'm1');
    assert.equal(saved.text, 'tin vi phạm mẫu');
    assert.equal(saved.reason, 'spam');
    assert.equal(saved.note, 'gửi lặp nhiều lần');
    assert.equal(saved.at, now);

    await assert.rejects(
      () => b.chat.report({ target: 'uidA', channel: 'region:lang', messageId: 'm1', text: 'x', reason: 'xyz' }),
      /invalid_reason/
    );
  });

  test('Ca 12: 35 tin trong kênh vùng → watchRegion chỉ trả 30 tin mới nhất theo thứ tự thời gian', async () => {
    const { be, b } = await setupTwoUsers();
    const baseAt = be.client('uidB').now() - 60_000;

    for (let i = 1; i <= 35; i += 1) {
      const id = `msg_${String(i).padStart(2, '0')}`;
      be.seed(`online/chat/region/lang/${id}`, {
        from: 'uidA',
        name: 'An',
        text: `tin số ${i}`,
        at: baseAt + i * 1000,
      });
    }

    let latest = [];
    const off = b.chat.watchRegion('lang', (msgs) => { latest = msgs; });
    await be.flush();

    assert.equal(latest.length, 30);
    assert.equal(latest[0].text, 'tin số 6');
    assert.equal(latest[29].text, 'tin số 35');
    off();
  });

  test('Ca 13: pruneRegion xóa tin cũ hơn 24 giờ (tối đa 20 tin mỗi lần) và giữ tin mới', async () => {
    const { be, a } = await setupTwoUsers();
    const { REGION_RETENTION_MS } = await loadConfig();
    const now = be.client('uidA').now();

    for (let i = 1; i <= 25; i += 1) {
      const id = `old_${String(i).padStart(2, '0')}`;
      be.seed(`online/chat/region/hai-dang/${id}`, {
        from: 'uidA',
        name: 'An',
        text: `cũ ${i}`,
        at: now - REGION_RETENTION_MS - (30 - i) * 1000,
      });
    }
    for (let i = 1; i <= 3; i += 1) {
      be.seed(`online/chat/region/hai-dang/fresh_${i}`, {
        from: 'uidA',
        name: 'An',
        text: `mới ${i}`,
        at: now - 5000 + i * 100,
      });
    }

    const removed1 = await a.chat.pruneRegion('hai-dang');
    assert.equal(removed1, 20, 'mỗi lần pruneRegion xóa tối đa 20 tin cũ');

    const removed2 = await a.chat.pruneRegion('hai-dang');
    assert.equal(removed2, 5, 'lần 2 xóa nốt 5 tin cũ còn lại');

    const remaining = be.dump('online/chat/region/hai-dang') || {};
    assert.deepEqual(Object.keys(remaining).sort(), ['fresh_1', 'fresh_2', 'fresh_3']);
  });

  test('Biên bổ sung: sendDm khi đã chặn → blocked, watchConversations ẩn người bị chặn, và trần 20 tin/phút', async () => {
    const { be, a, b } = await setupTwoUsers();
    await a.friends.send('uidB');
    await b.friends.accept('uidA');
    await a.chat.sendDm('uidB', 'chào bạn');
    await be.flush();

    let convsA = [];
    const off = a.chat.watchConversations((list) => { convsA = list; });
    await be.flush();
    assert.equal(convsA.some((c) => c.uid === 'uidB'), true);

    await a.friends.block('uidB');
    await be.flush();
    assert.equal(convsA.some((c) => c.uid === 'uidB'), false, 'watchConversations phải ẩn người đã chặn');
    await assert.rejects(() => a.chat.sendDm('uidB', 'nhắn lại'), /blocked/);
    off();

    // Trần 20 tin / 60 s trong chatService (B chưa gửi tin nào)
    for (let i = 0; i < 20; i += 1) {
      if (i > 0) be.advance(2500);
      await b.chat.sendRegion('lang', `tin ${i + 1}`, 'Minh Khang');
    }
    be.advance(2500); // t = 50 000 ms (≥ 2 s sau tin trước nhưng đã đủ 20 tin trong 60 s)
    await assert.rejects(() => b.chat.sendRegion('lang', 'tin 21', 'Minh Khang'), /too_fast/);
  });
});

describe('T21 · Kiểm tra tĩnh rules chat, dm, chatMeta, reports', () => {
  test('Ca 14: database.rules.json có nhánh chat/region (now - 2000 & 240), dm (beginsWith), chatMeta, reports, admins', () => {
    const rulesPath = path.join(REPO_ROOT, 'database.rules.json');
    const json = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
    const online = json.rules?.online;
    assert.ok(online, 'thiếu nhánh rules.online');

    const regionRoot = online.chat?.region;
    assert.ok(regionRoot, 'thiếu nhánh online.chat.region');
    const regionKey = Object.keys(regionRoot).find((k) => k.startsWith('$'));
    assert.ok(regionKey, 'thiếu wildcard $region trong online.chat.region');
    const regionText = JSON.stringify(regionRoot[regionKey]);
    assert.ok(regionText.includes('now - 2000'), 'chat.region phải kiểm khoảng cách now - 2000');
    assert.ok(regionText.includes('240'), 'chat.region phải giới hạn độ dài 240');
    assert.ok(regionText.includes('auth.uid'), 'chat.region phải kiểm auth.uid');

    const dmRoot = online.dm;
    assert.ok(dmRoot, 'thiếu nhánh online.dm');
    const pairKey = Object.keys(dmRoot).find((k) => k.startsWith('$'));
    assert.ok(pairKey, 'thiếu wildcard $pair trong online.dm');
    const pairNode = dmRoot[pairKey];
    assert.equal(typeof pairNode['.read'], 'string');
    assert.ok(pairNode['.read'].includes('beginsWith'), 'online.dm.$pair[.read] phải chứa beginsWith');
    assert.ok(pairNode['.read'].includes('endsWith'), 'online.dm.$pair[.read] phải chứa endsWith');

    assert.ok(online.dmIndex, 'thiếu nhánh online.dmIndex');
    assert.ok(online.dmRead, 'thiếu nhánh online.dmRead');
    assert.ok(online.chatMeta, 'thiếu nhánh online.chatMeta');
    assert.ok(online.reports, 'thiếu nhánh online.reports');
    assert.ok(online.admins, 'thiếu nhánh online.admins');
  });
});
