// T33 — Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội.
// Spec: docs/specs/T33.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadTeamsLogic = () => import('../src/online/logic/teams.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

const DEFAULT_POSE = { x: 0, z: 3.5, facing: 0, aboard: false };

async function setupTeamABAndOutsiderC() {
  const { createMemoryBackend } = await loadMemoryStore();
  const { createOnline } = await loadTransport();
  const be = createMemoryBackend();
  const a = createOnline({ store: be.client('uidA') });
  const b = createOnline({ store: be.client('uidB') });
  const c = createOnline({ store: be.client('uidC') });
  await a.profile.ensureProfile({ name: 'An Nhiên' });
  await b.profile.ensureProfile({ name: 'Bình Minh' });
  await c.profile.ensureProfile({ name: 'Châu Ngoài Đội' });

  const teamId = await a.teams.create('An Nhiên');
  await a.teams.invite('uidB');
  await b.teams.accept(teamId);
  await be.flush();
  return { be, a, b, c, teamId };
}

describe('T33 · Logic thuần chấm đồng đội & phòng ưu tiên (online/logic/teams.js)', () => {
  test('Ca 1: teammateDots chỉ lấy đồng đội (trừ mình) đang có trong poses và tạo chữ cái đầu in hoa giữ dấu', async () => {
    const { teammateDots } = await loadTeamsLogic();

    const dots = teammateDots(
      [
        { uid: 'me', name: 'Mình' },
        { uid: 'b', name: 'bình' },
        { uid: 'c', name: 'Châu' },
      ],
      {
        me: { x: 9, z: 9 },
        b: { x: 1, z: 2 },
        x: { x: 0, z: 0 },
      },
      'me'
    );
    assert.deepEqual(dots, [{ uid: 'b', name: 'bình', initial: 'B', x: 1, z: 2 }]);

    // Giữ dấu tiếng Việt khi in hoa chữ cái đầu
    const accented = teammateDots(
      [
        { uid: 'me', name: 'Mình' },
        { uid: 'd', name: 'đức anh' },
        { uid: 'e', name: 'ánh nguyệt' },
      ],
      {
        d: { x: -3, z: 4 },
        e: { x: 5, z: -6 },
      },
      'me'
    );
    assert.deepEqual(
      accented.map(({ uid, initial }) => ({ uid, initial })),
      [
        { uid: 'd', initial: 'Đ' },
        { uid: 'e', initial: 'Á' },
      ]
    );

    assert.deepEqual(teammateDots([], { b: { x: 1, z: 2 } }, 'me'), []);
    assert.deepEqual(teammateDots([{ uid: 'b', name: 'Bình' }], null, 'me'), []);
  });

  test('Ca 2: teammateRooms loại trừ mình, loại rỗng/trùng và sắp theo số đồng đội giảm dần', async () => {
    const { teammateRooms, teamRoster } = await loadTeamsLogic();

    const rooms = teammateRooms(
      [
        { uid: 'me', name: 'Mình', room: 'kp-3' },
        { uid: 'b', name: 'Bình', room: 'kp-2' },
        { uid: 'c', name: 'Châu', room: 'kp-2' },
        { uid: 'd', name: 'Duy', room: 'kp-1' },
        { uid: 'e', name: 'Em', room: null },
      ],
      'me'
    );
    assert.deepEqual(rooms, ['kp-2', 'kp-1']);

    assert.deepEqual(teammateRooms([{ uid: 'me', name: 'Mình', room: 'kp-1' }], 'me'), []);
    assert.deepEqual(teammateRooms([], 'me'), []);

    // teamRoster trả thêm trường room từ members[uid].room
    const roster = teamRoster({
      leader: 'uidA',
      members: {
        uidA: { n: 'An', j: 1, slot: 0, room: 'kp-2' },
        uidB: { n: 'Bình', j: 2, slot: 1 },
      },
    });
    assert.equal(roster[0].room, 'kp-2');
    assert.equal(roster[1].room ?? null, null);
  });

  test('Ca 2b: rời đội hoặc đổi đội trong chatViewReducer phải xóa số tin chưa đọc của kênh đội cũ', async () => {
    const { chatViewReducer, initialChatView, totalUnread } = await import('../src/online/logic/chatView.js');

    let s = initialChatView('lang');
    s = chatViewReducer(s, { type: 'team', teamId: 'team-1' });
    s = chatViewReducer(s, {
      type: 'messages',
      channel: 'team:team-1',
      me: 'uidA',
      messages: [
        { id: 'm1', from: 'uidB', text: 'tập hợp nhé', at: 1000 },
        { id: 'm2', from: 'uidB', text: 'nhanh lên', at: 2000 },
      ],
    });
    assert.equal(totalUnread(s), 2);

    // Rời đội → tab Đội biến mất, số tin chưa đọc của đội cũ phải được dọn về 0
    const left = chatViewReducer(s, { type: 'team', teamId: null });
    assert.equal(left.unread['team:team-1'], undefined);
    assert.equal(totalUnread(left), 0);

    // Chuyển sang đội khác cũng phải dọn unread của đội cũ
    const switched = chatViewReducer(s, { type: 'team', teamId: 'team-2' });
    assert.equal(switched.unread['team:team-1'], undefined);
    assert.equal(totalUnread(switched), 0);
  });
});

describe('T33 · Chat đội, setMyRoom & ưu tiên phòng đồng đội qua memoryStore', () => {
  test('Ca 3: C ngoài đội gọi watchTeam/sendTeam đều bị reject not_member; B nhận tin A gửi trên kênh đội', async () => {
    const { be, a, b, c, teamId } = await setupTeamABAndOutsiderC();

    let outsiderGot = [];
    await assert.rejects(
      async () => c.chat.watchTeam(teamId, (m) => { outsiderGot = m; }),
      /not_member/
    );
    await assert.rejects(
      () => c.chat.sendTeam(teamId, 'nghe lén', 'Châu'),
      /not_member/
    );

    let msgsB = [];
    const offB = await b.chat.watchTeam(teamId, (msgs) => { msgsB = msgs; });
    assert.equal(typeof offB, 'function', 'watchTeam phải trả hàm hủy đăng ký');
    await be.flush();

    const sent = await a.chat.sendTeam(teamId, 'tập hợp ở đồi trúc nhé', 'An Nhiên');
    await be.flush();

    assert.equal(sent.from, 'uidA');
    assert.equal(sent.text, 'tập hợp ở đồi trúc nhé');
    assert.ok(be.dump(`online/chat/team/${teamId}/${sent.id}`), 'tin đội phải lưu ở online/chat/team/{teamId}');
    assert.equal(msgsB.length, 1);
    assert.equal(msgsB[0].text, 'tập hợp ở đồi trúc nhé');
    assert.equal(msgsB[0].from, 'uidA');
    assert.equal(outsiderGot.length, 0, 'người ngoài đội không được gắn listener');

    offB();
  });

  test('Ca 4: sendTeam dùng chung bộ đếm tốc độ 2 s & chatMeta với kênh vùng (gửi liên tiếp → too_fast)', async () => {
    const { be, a, teamId } = await setupTeamABAndOutsiderC();

    await a.chat.sendTeam(teamId, 'tin đội 1', 'An');
    await assert.rejects(() => a.chat.sendTeam(teamId, 'tin đội 2', 'An'), /too_fast/);

    // Đủ 2 s gửi kênh vùng, ngay sau đó gửi kênh đội vẫn bị chặn vì dùng chung giới hạn tốc độ
    be.advance(2000);
    await a.chat.sendRegion('lang', 'tin vùng', 'An');
    await assert.rejects(() => a.chat.sendTeam(teamId, 'tin đội sát nút', 'An'), /too_fast/);

    be.advance(2000);
    const ok = await a.chat.sendTeam(teamId, 'tin đội sau 2s', 'An');
    assert.equal(ok.text, 'tin đội sau 2s');
  });

  test('Ca 5: B ở kp-2 (setMyRoom), kp-1 có 3 người → A ưu tiên vào kp-2; khi kp-2 đầy 8 → người đội kế tiếp vào kp-1', async () => {
    const { be, a, b, teamId } = await setupTeamABAndOutsiderC();
    const { createOnline } = await loadTransport();
    const { teamRoster, teammateRooms } = await loadTeamsLogic();

    // Tạo thêm đồng đội D vào cùng đội
    const d = createOnline({ store: be.client('uidD') });
    await d.profile.ensureProfile({ name: 'Duy' });
    await a.teams.invite('uidD');
    await d.teams.accept(teamId);

    // 3 người ở kp-1
    for (let i = 1; i <= 3; i += 1) {
      const u = createOnline({ store: be.client(`r1_${i}`) });
      const res = await u.rooms.join({ name: `Khách ${i}`, color: 'blue', pose: DEFAULT_POSE });
      assert.equal(res.roomId, 'kp-1');
    }

    // B vào kp-2 và ghi setMyRoom('kp-2')
    const resB = await b.rooms.join({ name: 'Bình', color: 'red', pose: DEFAULT_POSE, preferRoomIds: ['kp-2'] });
    assert.equal(resB.roomId, 'kp-2');
    await b.teams.setMyRoom(resB.roomId);
    assert.equal(be.dump(`online/teams/${teamId}/members/uidB/room`), 'kp-2');

    // A tính preferRoomIds từ đội và join → vào đúng kp-2
    const roster = teamRoster(be.dump(`online/teams/${teamId}`));
    const preferA = teammateRooms(roster, 'uidA');
    assert.deepEqual(preferA, ['kp-2']);

    const resA = await a.rooms.join({ name: 'An', color: 'green', pose: DEFAULT_POSE, preferRoomIds: preferA });
    assert.equal(resA.roomId, 'kp-2');

    // Lấp đầy 6 ghế còn lại của kp-2 (tổng 8 người trong kp-2)
    for (let i = 1; i <= 6; i += 1) {
      const filler = createOnline({ store: be.client(`r2_${i}`) });
      const r = await filler.rooms.join({ name: `Bạn ${i}`, color: 'gold', pose: DEFAULT_POSE, preferRoomIds: ['kp-2'] });
      assert.equal(r.roomId, 'kp-2');
    }

    // Đồng đội D join ưu tiên kp-2 nhưng kp-2 đã đầy → rơi sang kp-1 (đông nhất chưa đầy)
    const resD = await d.rooms.join({ name: 'Duy', color: 'blue', pose: DEFAULT_POSE, preferRoomIds: ['kp-2'] });
    assert.equal(resD.roomId, 'kp-1');
  });

  test('Ca 5b: khi kp-1 rỗng nhưng đồng đội B đang ở kp-2, A join với preferRoomIds vẫn phải vào kp-2', async () => {
    const { be, a, b, teamId } = await setupTeamABAndOutsiderC();
    const { createOnline } = await loadTransport();
    const { teamRoster, teammateRooms } = await loadTeamsLogic();

    // Lấp 1 người tạm ở kp-1 để B được phân sang kp-2 (hoặc B đang ở kp-2), sau đó người ở kp-1 rời đi
    const temp = createOnline({ store: be.client('temp_r1') });
    await temp.rooms.join({ name: 'Tạm', color: 'blue', pose: DEFAULT_POSE });
    const resB = await b.rooms.join({ name: 'Bình', color: 'red', pose: DEFAULT_POSE, preferRoomIds: ['kp-2'] });
    assert.equal(resB.roomId, 'kp-2');
    await b.teams.setMyRoom('kp-2');
    await temp.rooms.leave(); // kp-1 giờ trống hoàn toàn!

    const roster = teamRoster(be.dump(`online/teams/${teamId}`));
    const preferA = teammateRooms(roster, 'uidA');
    assert.deepEqual(preferA, ['kp-2']);

    const resA = await a.rooms.join({ name: 'An', color: 'green', pose: DEFAULT_POSE, preferRoomIds: preferA });
    assert.equal(resA.roomId, 'kp-2', 'A phải vào chung phòng kp-2 với đồng đội B dù kp-1 đang rỗng');
  });

  test('Ca 6: setMyRoom(null) xóa room; sau khi A leave đội thì setMyRoom là no-op không ném lỗi', async () => {
    const { be, a, b, teamId } = await setupTeamABAndOutsiderC();

    await a.teams.setMyRoom('kp-2');
    assert.equal(be.dump(`online/teams/${teamId}/members/uidA/room`), 'kp-2');

    await a.teams.setMyRoom(null);
    assert.equal(be.dump(`online/teams/${teamId}/members/uidA/room`), undefined);

    await a.teams.leave();
    await be.flush();

    // Không ném lỗi và không ghi lại vào đội cũ
    await a.teams.setMyRoom('kp-1');
    await a.teams.setMyRoom(null);
    assert.equal(be.dump(`online/teams/${teamId}/members/uidA`), undefined);

    // Dọn B
    await b.teams.leave();
  });
});

describe('T33 · Kiểm tra tĩnh rules chat đội, members.room & nối UI/Minimap/useRoom', () => {
  test('database.rules.json có nhánh online.chat.team và cho phép trường room trên online.teams.$team.members.$m', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const online = json.rules?.online;

    const teamChat = online?.chat?.team;
    assert.ok(teamChat, 'thiếu nhánh online.chat.team');
    const chatKey = Object.keys(teamChat).find((k) => k.startsWith('$'));
    assert.ok(chatKey, 'thiếu wildcard $team trong online.chat.team');
    const chatNode = teamChat[chatKey];
    assert.equal(typeof chatNode['.read'], 'string');
    assert.ok(chatNode['.read'].includes('online/teams/'), 'chat.team[.read] phải kiểm thành viên đội');
    const chatText = JSON.stringify(chatNode);
    assert.ok(chatText.includes('now - 2000'), 'chat.team phải kiểm giới hạn 2 s');
    assert.ok(chatText.includes('240'), 'chat.team phải kiểm độ dài tối đa 240');

    const teamKey = Object.keys(online?.teams || {}).find((k) => k.startsWith('$'));
    const membersNode = online?.teams?.[teamKey]?.members;
    const memberKey = Object.keys(membersNode || {}).find((k) => k.startsWith('$'));
    const roomRule = membersNode?.[memberKey]?.room;
    assert.ok(roomRule, 'thiếu rule room trong online.teams.$team.members.$m');
    assert.ok(JSON.stringify(roomRule).includes('kp-'), 'room rule phải kiểm định dạng phòng kp-1..20');
  });

  test('ChatPanel (tab Đội), MinimapHud (teammatesRef, 1 vòng rAF), useRoom (preferRoomIds + setMyRoom) & GameRoute được nối', () => {
    const chatPanelSrc = fs.readFileSync(path.join(SRC_DIR, 'components/online/ChatPanel.jsx'), 'utf8');
    assert.match(chatPanelSrc, /['"]team['"]/, 'ChatPanel phải có tab team (Đội)');
    assert.match(chatPanelSrc, /team:/, 'ChatPanel phải hỗ trợ kênh team:<teamId>');

    const minimapSrc = fs.readFileSync(path.join(SRC_DIR, 'game/ui/MinimapHud.jsx'), 'utf8');
    assert.match(minimapSrc, /teammatesRef/, 'MinimapHud phải nhận prop tùy chọn teammatesRef');
    assert.match(minimapSrc, /#8E191B/i, 'MinimapHud phải vẽ chấm đồng đội màu son #8E191B');
    const rafMatches = minimapSrc.match(/requestAnimationFrame\s*\(/g) || [];
    assert.ok(rafMatches.length <= 2, 'MinimapHud không được tạo vòng requestAnimationFrame mới ngoài vòng vẽ hiện có');

    const useRoomSrc = fs.readFileSync(path.join(SRC_DIR, 'online/hooks/useRoom.js'), 'utf8');
    assert.match(useRoomSrc, /preferRoomIds/, 'useRoom phải nhận và truyền preferRoomIds');
    assert.match(useRoomSrc, /setMyRoom/, 'useRoom phải đồng bộ phòng lên teams.setMyRoom');

    const routeSrc = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');
    assert.match(routeSrc, /teammatesRef/, 'GameRoute phải truyền teammatesRef cho MinimapHud');
    assert.match(routeSrc, /teammateDots/, 'GameRoute phải tính chấm đồng đội qua teammateDots');
  });

  test('Hồi quy HUD Pha 9: z-index .harbor-toast > .vv-friends-backdrop, .vv-chat-dot không co bẹp & tab Bạn bè/Đội không cắt badge', () => {
    const gameCss = fs.readFileSync(path.join(SRC_DIR, 'game/game.css'), 'utf8');
    const onlineCss = fs.readFileSync(path.join(SRC_DIR, 'components/online/online.css'), 'utf8');

    const toastZ = Number(gameCss.match(/\.harbor-toast\s*\{[^}]*z-index:\s*(\d+)/s)?.[1] || 0);
    const backdropZ = Number(onlineCss.match(/\.vv-friends-backdrop\s*\{[^}]*z-index:\s*(\d+)/s)?.[1] || 0);
    assert.ok(toastZ > backdropZ, `z-index .harbor-toast (${toastZ}) phải lớn hơn .vv-friends-backdrop (${backdropZ})`);

    assert.match(onlineCss, /\.vv-chat-dot\s*\{[^}]*flex:\s*(none|0\s+0\s+auto)/s, '.vv-chat-dot phải không bị co ngang');
    assert.match(onlineCss, /\.vv-chat-tab:first-child\s*\{[^}]*min-width:\s*0/s, 'chỉ tab đầu tiên mới co giãn ellipsis');
    assert.match(gameCss, /@media\s*\(max-height:\s*440px\)\s*and\s*\(orientation:\s*landscape\)[\s\S]*?\.harbor-online-bar\s*\{[^}]*flex-wrap:\s*nowrap/s, 'landscape phải giữ gọn .harbor-online-bar');
  });
});
