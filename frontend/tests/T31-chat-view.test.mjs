// T31 — Giao diện chat trong /game3d (kênh Vùng / Bạn bè, báo cáo, chặn).
// Spec: docs/specs/T31.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '../src');

const loadChatView = () => import('../src/online/logic/chatView.js');

function deepFreeze(obj) {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const v of Object.values(obj)) deepFreeze(v);
  }
  return obj;
}

describe('T31 · Logic thuần chatView', () => {
  test('Ca 1: initialChatView("lang") khởi tạo tab region và activeChannel = "region:lang"', async () => {
    const { initialChatView, activeChannel, totalUnread } = await loadChatView();
    const s = initialChatView('lang');
    assert.equal(s.tab, 'region');
    assert.equal(s.regionId, 'lang');
    assert.equal(s.dmWith, null);
    assert.equal(s.open, false);
    assert.equal(activeChannel(s), 'region:lang');
    assert.equal(totalUnread(s), 0);
  });

  test('Ca 2: đổi vùng cập nhật activeChannel sang vùng mới, giữ nguyên draft kênh cũ và xóa unread kênh mới', async () => {
    const { initialChatView, chatViewReducer, activeChannel } = await loadChatView();
    let s = initialChatView('lang');
    s = chatViewReducer(s, { type: 'draft', channel: 'region:lang', text: 'đang viết dở' });
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'region:cho-noi',
      messages: [{ id: '1', from: 'uB', text: 'hi', at: 1000 }],
      me: 'uA',
    });
    assert.equal(s.unread['region:cho-noi'], 1);

    s = chatViewReducer(s, { type: 'region', regionId: 'cho-noi' });
    assert.equal(s.regionId, 'cho-noi');
    assert.equal(activeChannel(s), 'region:cho-noi');
    assert.equal(s.drafts['region:lang'], 'đang viết dở');
    assert.equal(s.unread['region:cho-noi'] ?? 0, 0);
  });

  test('Ca 3: nhận 3 tin của người khác khi panel đóng → unread = 3; mở panel và nhận lại → 0', async () => {
    const { initialChatView, chatViewReducer } = await loadChatView();
    const msgs = [
      { id: '1', from: 'uB', text: 'một', at: 1000 },
      { id: '2', from: 'uC', text: 'hai', at: 2000 },
      { id: '3', from: 'uB', text: 'ba', at: 3000 },
    ];

    let s = initialChatView('lang');
    s = chatViewReducer(s, { type: 'messages', channel: 'region:lang', messages: msgs, me: 'uA' });
    assert.equal(s.unread['region:lang'], 3);

    s = chatViewReducer(s, { type: 'open', open: true });
    s = chatViewReducer(s, { type: 'messages', channel: 'region:lang', messages: msgs, me: 'uA' });
    assert.equal(s.unread['region:lang'] ?? 0, 0);
    assert.equal(s.lastSeenAt['region:lang'], 3000);

    // Đóng lại và có thêm 1 tin mới → unread chỉ đếm tin mới đó (1)
    s = chatViewReducer(s, { type: 'open', open: false });
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'region:lang',
      messages: [...msgs, { id: '4', from: 'uB', text: 'bốn', at: 4000 }],
      me: 'uA',
    });
    assert.equal(s.unread['region:lang'], 1);
  });

  test('Ca 4: tin của chính mình không tăng unread', async () => {
    const { initialChatView, chatViewReducer } = await loadChatView();
    let s = initialChatView('lang');
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'region:lang',
      messages: [
        { id: '1', from: 'uA', text: 'tin mình 1', at: 1000 },
        { id: '2', from: 'uA', text: 'tin mình 2', at: 2000 },
      ],
      me: 'uA',
    });
    assert.equal(s.unread['region:lang'] ?? 0, 0);

    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'region:lang',
      messages: [
        { id: '1', from: 'uA', text: 'tin mình 1', at: 1000 },
        { id: '2', from: 'uB', text: 'tin bạn', at: 2000 },
        { id: '3', from: 'uA', text: 'tin mình 2', at: 3000 },
      ],
      me: 'uA',
    });
    assert.equal(s.unread['region:lang'], 1);
  });

  test('Ca 5: openDm chuyển sang tab friends, activeChannel = "dm:B" và xóa unread kênh đó', async () => {
    const { initialChatView, chatViewReducer, activeChannel } = await loadChatView();
    let s = initialChatView('lang');
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'dm:B',
      messages: [
        { id: '1', from: 'B', text: 'alo', at: 1000 },
        { id: '2', from: 'B', text: 'ơi', at: 2000 },
      ],
      me: 'A',
    });
    assert.equal(s.unread['dm:B'], 2);

    s = chatViewReducer(s, { type: 'openDm', uid: 'B' });
    assert.equal(s.tab, 'friends');
    assert.equal(s.dmWith, 'B');
    assert.equal(activeChannel(s), 'dm:B');
    assert.equal(s.unread['dm:B'] ?? 0, 0);
  });

  test('Ca 6: totalUnread cộng dồn unread của mọi kênh', async () => {
    const { initialChatView, chatViewReducer, totalUnread } = await loadChatView();
    let s = initialChatView('lang');
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'region:lang',
      messages: [
        { id: '1', from: 'B', text: '1', at: 1000 },
        { id: '2', from: 'C', text: '2', at: 2000 },
      ],
      me: 'A',
    });
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'dm:B',
      messages: [{ id: '3', from: 'B', text: '3', at: 3000 }],
      me: 'A',
    });
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'dm:C',
      messages: [
        { id: '4', from: 'C', text: '4', at: 4000 },
        { id: '5', from: 'C', text: '5', at: 5000 },
        { id: '6', from: 'C', text: '6', at: 6000 },
      ],
      me: 'A',
    });
    assert.equal(totalUnread(s), 6);
  });

  test('Ca 7: bubblesFrom bỏ tin cũ hơn 6 s, mỗi uid giữ tin mới nhất và cắt dài > 60 ký tự + "…"', async () => {
    const { bubblesFrom } = await loadChatView();
    const now = 100_000;
    const longText = 'A'.repeat(85);
    const msgs = [
      { id: '1', from: 'uOld', text: 'đã quá hạn', at: now - 6001 },
      { id: '2', from: 'uA', text: 'tin cũ hơn', at: now - 4000 },
      { id: '3', from: 'uA', text: 'tin mới nhất', at: now - 1000 },
      { id: '4', from: 'uLong', text: longText, at: now - 500 },
    ];

    const bubbles = bubblesFrom(msgs, now);
    assert.equal('uOld' in bubbles, false, 'tin cũ hơn 6 s phải bị bỏ');
    assert.deepEqual(bubbles.uA, { text: 'tin mới nhất', at: now - 1000 });
    assert.ok(bubbles.uLong, 'phải có bong bóng của uLong');
    assert.equal(bubbles.uLong.at, now - 500);
    assert.ok(bubbles.uLong.text.endsWith('…'), 'tin dài phải kết thúc bằng dấu …');
    assert.ok(bubbles.uLong.text.length <= 61, `tin đã cắt phải ≤ 61 ký tự, nhận ${bubbles.uLong.text.length}`);
    assert.ok(bubbles.uLong.text.startsWith('A'.repeat(59)));

    // Cửa sổ tùy chỉnh
    const narrow = bubblesFrom(msgs, now, 700);
    assert.deepEqual(Object.keys(narrow), ['uLong']);
  });

  test('Ca 8: chatViewReducer không làm biến đổi state đầu vào (deep-freeze)', async () => {
    const { initialChatView, chatViewReducer } = await loadChatView();
    const s0 = deepFreeze(initialChatView('lang'));
    const s1 = deepFreeze(chatViewReducer(s0, { type: 'draft', channel: 'region:lang', text: 'abc' }));
    const s2 = deepFreeze(chatViewReducer(s1, { type: 'region', regionId: 'hai-dang' }));
    const s3 = deepFreeze(chatViewReducer(s2, {
      type: 'messages',
      channel: 'region:hai-dang',
      messages: [{ id: '1', from: 'uB', text: 'hi', at: 1000 }],
      me: 'uA',
    }));
    const s4 = deepFreeze(chatViewReducer(s3, { type: 'open', open: true }));
    const s5 = deepFreeze(chatViewReducer(s4, { type: 'openDm', uid: 'uB' }));
    const s6 = deepFreeze(chatViewReducer(s5, { type: 'tab', tab: 'region' }));

    assert.equal(s0.regionId, 'lang');
    assert.equal(s0.open, false);
    assert.equal(s0.drafts['region:lang'], undefined);
    assert.equal(s6.tab, 'region');
  });
});

describe('T31 · Kiểm tra tĩnh ChatPanel, useChat & nối GameRoute', () => {
  test('ChatPanel.jsx, useChat.js tồn tại, không dùng dangerouslySetInnerHTML và có CSS vv-chat', () => {
    const panelPath = path.join(SRC_DIR, 'components/online/ChatPanel.jsx');
    const hookPath = path.join(SRC_DIR, 'online/hooks/useChat.js');
    const cssPath = path.join(SRC_DIR, 'components/online/online.css');
    const routePath = path.join(SRC_DIR, 'game/GameRoute.jsx');

    assert.equal(fs.existsSync(panelPath), true, 'thiếu components/online/ChatPanel.jsx');
    assert.equal(fs.existsSync(hookPath), true, 'thiếu online/hooks/useChat.js');

    const panelSrc = fs.readFileSync(panelPath, 'utf8');
    assert.doesNotMatch(panelSrc, /dangerouslySetInnerHTML/, 'ChatPanel không được dùng dangerouslySetInnerHTML');
    assert.doesNotMatch(panelSrc, /\.innerHTML\b/, 'ChatPanel không được gán innerHTML');

    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    assert.match(cssSrc, /\.vv-chat\b/, 'online.css phải có class gốc .vv-chat');

    const routeSrc = fs.readFileSync(routePath, 'utf8');
    assert.match(routeSrc, /ChatPanel/, 'GameRoute.jsx phải gắn ChatPanel');
    assert.match(routeSrc, /import\([^)]*ChatPanel/, 'ChatPanel phải được import động (React.lazy) trong GameRoute.jsx');
  });

  test('Hồi quy UI T31: phím Enter chặn dialog[open]/.vv-modal-backdrop và CSS .vv-chat không vượt 40dvh', () => {
    const panelSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/ChatPanel.jsx'), 'utf8');
    assert.match(panelSrc, /dialog\[open\]/, 'ChatPanel phím Enter phải chặn modal dùng <dialog open>');
    assert.match(panelSrc, /\.vv-modal-backdrop/, 'ChatPanel phím Enter phải chặn .vv-modal-backdrop');
    assert.match(panelSrc, /\[role="dialog"\]/, 'ChatPanel phím Enter phải chặn [role="dialog"]');

    const cssSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/online.css'), 'utf8');
    assert.doesNotMatch(cssSrc, /min-height:\s*180px\s*;/, 'không đặt cứng min-height: 180px làm vượt trần 40dvh trên màn hình thấp');
    assert.match(cssSrc, /orientation:\s*portrait/, 'online.css cần quy tắc riêng cho mobile dọc để không đè minimap');
    assert.match(cssSrc, /max-height:\s*440px[\s\S]*orientation:\s*landscape/, 'online.css cần quy tắc riêng cho mobile ngang thấp');
  });
});
