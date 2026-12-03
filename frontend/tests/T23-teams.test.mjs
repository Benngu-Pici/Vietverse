// T23 — Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game.
// Spec: docs/specs/T23.md (mục 1–7).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadConfig = () => import('../src/online/config.js');
const loadTeamsLogic = () => import('../src/online/logic/teams.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');

async function setupClients(ids = ['uidA', 'uidB', 'uidC', 'uidD', 'uidE']) {
  const { createMemoryBackend } = await loadMemoryStore();
  const { createOnline } = await loadTransport();
  const be = createMemoryBackend();
  const names = {
    uidA: 'An Nhiên',
    uidB: 'Bình Minh',
    uidC: 'Châu Anh',
    uidD: 'Duy Khang',
    uidE: 'Em Bé',
    uidX: 'Xuân Mai',
  };
  const stores = {};
  const clients = {};
  for (const uid of ids) {
    const store = be.client(uid);
    const client = createOnline({ store });
    await client.profile.ensureProfile({ name: names[uid] || uid });
    stores[uid] = store;
    clients[uid] = client;
  }
  return { be, stores, clients };
}

describe('T23 · Config & logic thuần đội (online/logic/teams.js)', () => {
  test('config.js bổ sung hằng số đội và đủ path builders (kể cả ghế 0)', async () => {
    const cfg = await loadConfig();
    assert.equal(cfg.TEAM_MAX, 4);
    assert.equal(cfg.TEAM_INVITE_TTL_MS, 5 * 60 * 1000);

    const { paths } = cfg;
    assert.equal(paths.team('t1'), 'online/teams/t1');
    assert.equal(paths.teamSlots('t1'), 'online/teams/t1/slots');
    assert.equal(paths.teamSlots('t1', 0), 'online/teams/t1/slots/0');
    assert.equal(paths.teamSlots('t1', 3), 'online/teams/t1/slots/3');
    assert.equal(paths.teamMembers('t1'), 'online/teams/t1/members');
    assert.equal(paths.teamMembers('t1', 'u1'), 'online/teams/t1/members/u1');
    assert.equal(paths.teamInvite('t1'), 'online/teams/t1/invites');
    assert.equal(paths.teamInvite('t1', 'u1'), 'online/teams/t1/invites/u1');
    assert.equal(paths.teamOf('u1'), 'online/teamOf/u1');
    assert.equal(paths.teamInbox('u1'), 'online/teamInbox/u1');
    assert.equal(paths.teamInbox('u1', 't1'), 'online/teamInbox/u1/t1');
  });

  test('Ca 1: nextLeader chọn j nhỏ nhất trong số còn lại, hòa theo uid nhỏ hơn, không còn ai trả null', async () => {
    const { nextLeader } = await loadTeamsLogic();

    assert.equal(nextLeader({ a: { j: 1 }, b: { j: 3 }, c: { j: 2 } }, 'a'), 'c');
    assert.equal(nextLeader({ a: { j: 1 } }, 'a'), null);
    assert.equal(nextLeader({ a: { j: 1 }, z: { j: 2 }, b: { j: 2 } }, 'a'), 'b');
    assert.equal(nextLeader({}, 'a'), null);
    assert.equal(nextLeader(null, 'a'), null);
  });

  test('Ca 2: freeTeamSlot trả ghế trống nhỏ nhất 0..max-1 và -1 khi đầy', async () => {
    const { freeTeamSlot } = await loadTeamsLogic();

    assert.equal(freeTeamSlot({ 0: 'a', 1: 'b', 2: 'c', 3: 'd' }), -1);
    assert.equal(freeTeamSlot({ 0: 'a', 2: 'c' }), 1);
    assert.equal(freeTeamSlot({ 1: 'b', 2: 'c' }), 0);
    assert.equal(freeTeamSlot({}), 0);
    assert.equal(freeTeamSlot(null), 0);
    assert.equal(freeTeamSlot({ 0: 'a', 1: 'b' }, 2), -1);
  });

  test('Ca 3: inviteValid kiểm hạn 5 phút (300000 ms) nghiêm ngặt', async () => {
    const { inviteValid } = await loadTeamsLogic();
    const now = 1_700_000_500_000;

    assert.equal(inviteValid({ at: now - 299999 }, now), true);
    assert.equal(inviteValid({ at: now }, now), true);
    assert.equal(inviteValid({ at: now - 300000 }, now), false);
    assert.equal(inviteValid({ at: now - 300001 }, now), false);
    assert.equal(inviteValid(null, now), false);
    assert.equal(inviteValid({}, now), false);
  });

  test('Ca 4: canInvite kiểm đủ các nhánh no_team, not_leader, self, already_member, target_in_team, full, pending, ok', async () => {
    const { canInvite } = await loadTeamsLogic();
    const now = 1_700_000_500_000;
    const baseTeam = {
      leader: 'uidA',
      slots: { 0: 'uidA', 1: 'uidB' },
      members: {
        uidA: { n: 'An', j: 1, slot: 0 },
        uidB: { n: 'Bình', j: 2, slot: 1 },
      },
      invites: {
        uidPending: { from: 'uidA', at: now - 10_000 },
        uidExpired: { from: 'uidA', at: now - 300_001 },
      },
    };

    assert.deepEqual(
      canInvite({ team: null, me: 'uidA', target: 'uidC', targetTeamId: null, now }),
      { ok: false, reason: 'no_team' }
    );
    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidB', target: 'uidC', targetTeamId: null, now }),
      { ok: false, reason: 'not_leader' }
    );
    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidA', target: 'uidA', targetTeamId: null, now }),
      { ok: false, reason: 'self' }
    );
    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidA', target: 'uidB', targetTeamId: null, now }),
      { ok: false, reason: 'already_member' }
    );
    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidA', target: 'uidC', targetTeamId: 'team-other', now }),
      { ok: false, reason: 'target_in_team' }
    );

    const fullTeam = {
      leader: 'uidA',
      slots: { 0: 'uidA', 1: 'uidB', 2: 'uidC', 3: 'uidD' },
      members: {
        uidA: { n: 'A', j: 1, slot: 0 },
        uidB: { n: 'B', j: 2, slot: 1 },
        uidC: { n: 'C', j: 3, slot: 2 },
        uidD: { n: 'D', j: 4, slot: 3 },
      },
      invites: {},
    };
    assert.deepEqual(
      canInvite({ team: fullTeam, me: 'uidA', target: 'uidE', targetTeamId: null, now }),
      { ok: false, reason: 'full' }
    );

    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidA', target: 'uidPending', targetTeamId: null, now }),
      { ok: false, reason: 'pending' }
    );
    // Lời mời đã hết hạn có thể mời lại
    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidA', target: 'uidExpired', targetTeamId: null, now }),
      { ok: true, reason: null }
    );
    assert.deepEqual(
      canInvite({ team: baseTeam, me: 'uidA', target: 'uidC', targetTeamId: null, now }),
      { ok: true, reason: null }
    );
  });

  test('teamRoster sắp thành viên theo slot tăng dần và gắn đúng isLeader', async () => {
    const { teamRoster } = await loadTeamsLogic();

    assert.deepEqual(teamRoster(null), []);
    const roster = teamRoster({
      leader: 'uidB',
      members: {
        uidC: { n: 'Châu', j: 3, slot: 2 },
        uidA: { n: 'An', j: 1, slot: 0 },
        uidB: { n: 'Bình', j: 2, slot: 1 },
      },
    });
    assert.equal(roster.length, 3);
    assert.deepEqual(
      roster.map(({ uid, name, slot, isLeader }) => ({ uid, name, slot, isLeader })),
      [
        { uid: 'uidA', name: 'An', slot: 0, isLeader: false },
        { uid: 'uidB', name: 'Bình', slot: 1, isLeader: true },
        { uid: 'uidC', name: 'Châu', slot: 2, isLeader: false },
      ]
    );
  });
});

describe('T23 · teamService qua memoryStore (A/B/C/D/E)', () => {
  test('Ca 5: A create tạo teamOf/A, leader A, slot 0; create lần 2 bị từ chối already_in_team', async () => {
    const { be, clients } = await setupClients(['uidA']);
    const { createOnline } = await loadTransport();

    const teamId = await clients.uidA.teams.create('An Nhiên');
    assert.equal(typeof teamId, 'string');
    assert.ok(teamId.length > 0);

    assert.equal(be.dump('online/teamOf/uidA'), teamId);
    const saved = be.dump(`online/teams/${teamId}`);
    assert.equal(saved.leader, 'uidA');
    assert.equal(saved.slots[0], 'uidA');
    assert.equal(saved.members.uidA.slot, 0);
    assert.equal(saved.members.uidA.n, 'An Nhiên');

    await assert.rejects(() => clients.uidA.teams.create('An Nhiên'), /already_in_team/);

    const guest = createOnline({ store: be.client(null) });
    await assert.rejects(() => guest.teams.create('Khách'), /not_signed_in/);
  });

  test('Ca 6: A mời B (một update ghi invites + teamInbox), B accept vào slot 1 và dọn inbox; decline xóa lời mời', async () => {
    const { be, stores, clients } = await setupClients(['uidA', 'uidB', 'uidC']);
    const teamId = await clients.uidA.teams.create('An Nhiên');

    const origUpdate = stores.uidA.update.bind(stores.uidA);
    const payloads = [];
    stores.uidA.update = async (u) => {
      payloads.push(u);
      return origUpdate(u);
    };

    await clients.uidA.teams.invite('uidB');
    assert.equal(payloads.length, 1, 'invite phải ghi invites và teamInbox trong một update');
    const keys = Object.keys(payloads[0]);
    assert.ok(keys.includes(`online/teams/${teamId}/invites/uidB`));
    assert.ok(keys.includes(`online/teamInbox/uidB/${teamId}`));

    await clients.uidB.teams.accept(teamId);
    await be.flush();

    const team = be.dump(`online/teams/${teamId}`);
    assert.equal(team.slots[1], 'uidB');
    assert.equal(team.members.uidB.slot, 1);
    assert.equal(be.dump('online/teamOf/uidB'), teamId);
    assert.equal(be.dump(`online/teamInbox/uidB/${teamId}`), undefined);
    assert.equal(be.dump(`online/teams/${teamId}/invites/uidB`), undefined);

    // Từ chối lời mời xóa cả inbox lẫn invites
    await clients.uidA.teams.invite('uidC');
    await clients.uidC.teams.decline(teamId);
    await be.flush();
    assert.equal(be.dump(`online/teamInbox/uidC/${teamId}`), undefined);
    assert.equal(be.dump(`online/teams/${teamId}/invites/uidC`), undefined);
    assert.equal(be.dump('online/teamOf/uidC'), undefined);
  });

  test('Ca 7: A mời C, D, E; C và D nhận → đội 4 người; E accept bị từ chối team_full', async () => {
    const { be, clients } = await setupClients(['uidA', 'uidB', 'uidC', 'uidD', 'uidE']);
    const teamId = await clients.uidA.teams.create('An Nhiên');
    await clients.uidA.teams.invite('uidB');
    await clients.uidB.teams.accept(teamId);

    // Mời C, D, E khi đội mới có 2 người
    await clients.uidA.teams.invite('uidC');
    await clients.uidA.teams.invite('uidD');
    await clients.uidA.teams.invite('uidE');

    await clients.uidC.teams.accept(teamId);
    await clients.uidD.teams.accept(teamId);
    await be.flush();

    const team = be.dump(`online/teams/${teamId}`);
    assert.equal(Object.keys(team.members).length, 4);

    await assert.rejects(() => clients.uidE.teams.accept(teamId), /team_full/);
    assert.equal(be.dump('online/teamOf/uidE'), undefined);
    assert.equal(be.dump(`online/teams/${teamId}/members/uidE`), undefined);
  });

  test('Ca 8: Lời mời quá 5 phút (advance 300001) → accept reject invite_expired và watchInbox không còn lời mời đó', async () => {
    const { be, clients } = await setupClients(['uidA', 'uidB']);
    const teamId = await clients.uidA.teams.create('An Nhiên');
    await clients.uidA.teams.invite('uidB');

    let inboxBefore = [];
    const off1 = clients.uidB.teams.watchInbox((list) => { inboxBefore = list; });
    await be.flush();
    assert.equal(inboxBefore.length, 1);
    assert.equal(inboxBefore[0].teamId, teamId);
    off1();

    be.advance(300_001);

    await assert.rejects(() => clients.uidB.teams.accept(teamId), /invite_expired/);

    let inboxAfter = null;
    const off2 = clients.uidB.teams.watchInbox((list) => { inboxAfter = list; });
    await be.flush();
    assert.deepEqual(inboxAfter, []);
    off2();
  });

  test('Ca 9: X nhận lời mời từ đội 1 và đội 2 — nhận đội 1 rồi nhận đội 2 bị reject already_in_team', async () => {
    const { be, clients } = await setupClients(['uidA', 'uidB', 'uidX']);
    const team1 = await clients.uidA.teams.create('Đội 1');
    const team2 = await clients.uidB.teams.create('Đội 2');

    await clients.uidA.teams.invite('uidX');
    await clients.uidB.teams.invite('uidX');

    await clients.uidX.teams.accept(team1);
    await assert.rejects(() => clients.uidX.teams.accept(team2), /already_in_team/);
    await be.flush();

    assert.equal(be.dump('online/teamOf/uidX'), team1);
    assert.ok(be.dump(`online/teams/${team1}/members/uidX`));
    assert.equal(be.dump(`online/teams/${team2}/members/uidX`), undefined);
  });

  test('Ca 10 & Ca 11: leader leave chuyển giao cho người có j nhỏ nhất; người cuối rời thì xóa cả đội', async () => {
    const { be, clients } = await setupClients(['uidA', 'uidB', 'uidC']);
    const teamId = await clients.uidA.teams.create('An Nhiên');

    await clients.uidA.teams.invite('uidB');
    await clients.uidA.teams.invite('uidC');

    // C nhận trước (j nhỏ hơn), B nhận sau (j lớn hơn)
    be.advance(100);
    await clients.uidC.teams.accept(teamId);
    be.advance(100);
    await clients.uidB.teams.accept(teamId);
    await be.flush();

    // A (leader) rời → C phải lên làm leader
    await clients.uidA.teams.leave();
    await be.flush();

    assert.equal(be.dump('online/teamOf/uidA'), undefined);
    const afterA = be.dump(`online/teams/${teamId}`);
    assert.equal(afterA.leader, 'uidC');
    assert.equal(afterA.members.uidA, undefined);
    assert.equal(afterA.slots[0], undefined);

    // C rời → B lên làm leader
    await clients.uidC.teams.leave();
    await be.flush();
    assert.equal(be.dump(`online/teams/${teamId}/leader`), 'uidB');

    // B (người cuối) rời → xóa cả nhánh online/teams/{teamId}
    await clients.uidB.teams.leave();
    await be.flush();
    assert.equal(be.dump(`online/teams/${teamId}`), undefined);
    assert.equal(be.dump('online/teamOf/uidB'), undefined);
  });

  test('Ca 12: A kick(B) xóa B khỏi đội; watchMine của B phát teamId:null và dọn teamOf/B; thành viên thường kick bị not_leader', async () => {
    const { be, clients } = await setupClients(['uidA', 'uidB', 'uidC']);
    const teamId = await clients.uidA.teams.create('An Nhiên');
    await clients.uidA.teams.invite('uidB');
    await clients.uidA.teams.invite('uidC');
    await clients.uidB.teams.accept(teamId);
    await clients.uidC.teams.accept(teamId);

    // Thành viên thường không được kick
    await assert.rejects(() => clients.uidB.teams.kick('uidC'), /not_leader/);

    let mineB = null;
    const offB = clients.uidB.teams.watchMine((s) => { mineB = s; });
    await be.flush();
    assert.equal(mineB?.teamId, teamId);
    assert.equal(mineB?.isLeader, false);

    await clients.uidA.teams.kick('uidB');
    await be.flush();
    await be.flush();

    assert.equal(be.dump(`online/teams/${teamId}/members/uidB`), undefined);
    assert.equal(mineB?.teamId, null);
    assert.equal(be.dump('online/teamOf/uidB'), undefined);
    offB();
  });
});

describe('T23 · Kiểm tra tĩnh rules đội, tách lớp logic & nối UI', () => {
  test('Ca 13: database.rules.json có nhánh online.teams.$team.slots.$slot (/^[0-3]$/ và 300000), teamOf và teamInbox', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const online = json.rules?.online;
    assert.ok(online?.teams, 'thiếu nhánh online.teams');
    const teamKey = Object.keys(online.teams).find((k) => k.startsWith('$'));
    assert.ok(teamKey, 'thiếu wildcard $team trong online.teams');
    const teamNode = online.teams[teamKey];
    assert.equal(typeof teamNode['.read'], 'string');
    assert.ok(teamNode['.read'].includes('members/'), 'teams.$team[.read] phải kiểm thành viên');
    assert.ok(teamNode['.read'].includes('invites/'), 'teams.$team[.read] phải cho người được mời đọc');

    const slotKey = Object.keys(teamNode.slots || {}).find((k) => k.startsWith('$'));
    assert.ok(slotKey, 'thiếu wildcard $slot trong online.teams.$team.slots');
    const slotText = JSON.stringify(teamNode.slots[slotKey]);
    assert.ok(slotText.includes('/^[0-3]$/'), 'rules slots phải kiểm /^[0-3]$/');
    assert.ok(slotText.includes('300000'), 'rules slots phải kiểm hạn lời mời 300000 ms');

    const invitesText = JSON.stringify(teamNode.invites || {});
    assert.ok(invitesText.includes('online/blocks/'), 'rules invites phải kiểm chặn online/blocks/');

    assert.ok(online.teamOf, 'thiếu nhánh online.teamOf');
    assert.ok(online.teamInbox, 'thiếu nhánh online.teamInbox');
  });

  test('Ca 13b (hồi quy rules): mọi phương thức trong database.rules.json phải thuộc API Firebase RTDB Security Rules (cấm numChildren)', () => {
    const raw = fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8');
    // Danh sách phương thức hợp lệ của RuleDataSnapshot & String trong Firebase RTDB Security Rules
    const ALLOWED_METHODS = new Set([
      'val', 'child', 'parent', 'hasChild', 'hasChildren', 'exists', 'getPriority',
      'isNumber', 'isString', 'isBoolean',
      'contains', 'beginsWith', 'endsWith', 'replace', 'toLowerCase', 'toUpperCase', 'matches',
    ]);
    const found = [...new Set([...raw.matchAll(/\.([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g)].map((m) => m[1]))];
    const invalid = found.filter((m) => !ALLOWED_METHODS.has(m));
    assert.deepEqual(
      invalid,
      [],
      `database.rules.json dùng phương thức không tồn tại trong Firebase RTDB Security Rules: ${invalid.join(', ')}`
    );
  });

  test('T23 UI & hook: useTeam.js, TeamPanel.jsx, CSS .vv-team, nối GameRoute (import động) & logic không đụng firebase/react', () => {
    const logicPath = path.join(SRC_DIR, 'online/logic/teams.js');
    const hookPath = path.join(SRC_DIR, 'online/hooks/useTeam.js');
    const panelPath = path.join(SRC_DIR, 'components/online/TeamPanel.jsx');
    const cssPath = path.join(SRC_DIR, 'components/online/online.css');
    const routePath = path.join(SRC_DIR, 'game/GameRoute.jsx');

    assert.equal(fs.existsSync(logicPath), true, 'thiếu online/logic/teams.js');
    assert.equal(fs.existsSync(hookPath), true, 'thiếu online/hooks/useTeam.js');
    assert.equal(fs.existsSync(panelPath), true, 'thiếu components/online/TeamPanel.jsx');

    const logicSrc = fs.readFileSync(logicPath, 'utf8');
    assert.doesNotMatch(logicSrc, /from\s+['"](firebase|react|three)/, 'online/logic/teams.js phải là logic thuần');

    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    assert.match(cssSrc, /\.vv-team\b/, 'online.css phải có class gốc .vv-team');

    const routeSrc = fs.readFileSync(routePath, 'utf8');
    assert.match(routeSrc, /import\([^)]*TeamPanel/, 'TeamPanel phải được import động trong GameRoute.jsx');
    assert.match(routeSrc, /onInviteTeam/, 'GameRoute.jsx phải nối onInviteTeam tới FriendsPanel');
  });
});
