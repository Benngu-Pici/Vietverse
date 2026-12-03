// T24 — Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) & Rương Đồng Tâm (2 người), biên nhận thưởng 1 lần.
// Spec: docs/specs/T24.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { regionAt, walkable } from '../src/game/world/terrain.js';
import { STONE_LANTERNS } from '../src/game/world/puzzleActivity.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');

const loadCoopLogic = () => import('../src/online/logic/coop.js');
const loadMemoryStore = () => import('../src/online/store/memoryStore.js');
const loadTransport = () => import('../src/online/transport/index.js');
const loadProgress = () => import('../src/game/progress/useHarborProgress.js');

describe('T24 · Logic thuần hợp tác (online/logic/coop.js)', () => {
  test('Ca 1: COOP_CHEST đứng được tại vùng lang và mọi site của cả 2 thử thách đều walkable + đúng cấu hình', async () => {
    const {
      COOP_REWARD,
      COOP_RESULT_COOLDOWN_MS,
      COOP_CHEST,
      COOP_CHALLENGES,
      coopSiteNear,
    } = await loadCoopLogic();

    assert.deepEqual(COOP_REWARD, { coins: 30, exp: 20 });
    assert.equal(COOP_RESULT_COOLDOWN_MS, 60_000);
    assert.equal(walkable(COOP_CHEST.x, COOP_CHEST.z), true, 'COOP_CHEST phải walkable');
    assert.equal(regionAt(COOP_CHEST.x, COOP_CHEST.z), 'lang', 'COOP_CHEST phải thuộc vùng lang');

    const denDa = COOP_CHALLENGES.find((c) => c.id === 'coop-den-da');
    const ruong = COOP_CHALLENGES.find((c) => c.id === 'coop-ruong-dong-tam');
    assert.ok(denDa, 'thiếu thử thách coop-den-da');
    assert.ok(ruong, 'thiếu thử thách coop-ruong-dong-tam');

    assert.equal(denDa.region, 'doi-truc');
    assert.equal(denDa.required, 3);
    assert.equal(denDa.windowMs, 10_000);
    assert.deepEqual(denDa.sites.map((s) => s.id), STONE_LANTERNS.map((s) => s.id));

    assert.equal(ruong.region, 'lang');
    assert.equal(ruong.required, 2);
    assert.equal(ruong.windowMs, 5_000);
    assert.deepEqual(ruong.sites.map((s) => s.id), ['trai', 'phai']);

    for (const ch of COOP_CHALLENGES) {
      for (const site of ch.sites) {
        assert.equal(
          walkable(site.x, site.z),
          true,
          `site ${ch.id}/${site.id} (${site.x}, ${site.z}) phải walkable`
        );
        const near = coopSiteNear(site.x, site.z);
        assert.equal(near?.challenge?.id, ch.id);
        assert.equal(near?.site?.id, site.id);
      }
    }
    assert.equal(coopSiteNear(45, 45), null, 'điểm xa mọi site phải trả null');
  });

  test('Ca 2 & Ca 3: evaluateCoop hoàn thành khi đủ 3 người khác nhau trong 10 s và thất bại khi quá 10 s', async () => {
    const { COOP_CHALLENGES, evaluateCoop } = await loadCoopLogic();
    const denDa = COOP_CHALLENGES.find((c) => c.id === 'coop-den-da');
    const t = 1_700_000_000_000;
    const acts = {
      c: { site: '2010', at: t + 9000 },
      a: { site: '1010', at: t },
      b: { site: '1054', at: t + 3000 },
    };

    const ok = evaluateCoop(denDa, acts, { now: t + 9000, teamUids: ['c', 'a', 'b'] });
    assert.equal(ok.done, true);
    assert.deepEqual(ok.participants, ['a', 'b', 'c']);
    assert.deepEqual([...ok.litSites].sort(), ['1010', '1054', '2010']);

    // Biên đúng 10000 ms (at >= now - windowMs) vẫn hợp lệ
    const edge = evaluateCoop(denDa, acts, { now: t + 10000, teamUids: ['a', 'b', 'c'] });
    assert.equal(edge.done, true);

    // Ca 3: now = t + 10001 → act của a hết hạn
    const expired = evaluateCoop(denDa, acts, { now: t + 10001, teamUids: ['a', 'b', 'c'] });
    assert.equal(expired.done, false);
    assert.equal(expired.litSites.includes('1010'), false);
    assert.equal(expired.litSites.includes('1054'), true);
    assert.equal(expired.litSites.includes('2010'), true);
  });

  test('Ca 4 & Ca 5: 1 người bấm cả 3 trụ → done:false; act của người ngoài đội không được tính', async () => {
    const { COOP_CHALLENGES, evaluateCoop } = await loadCoopLogic();
    const denDa = COOP_CHALLENGES.find((c) => c.id === 'coop-den-da');
    const t = 1_700_000_000_000;

    // 1 người bấm trụ cuối (acts chỉ giữ act gần nhất của mỗi uid)
    const solo = evaluateCoop(
      denDa,
      { a: { site: '2010', at: t + 2000 } },
      { now: t + 2000, teamUids: ['a', 'b', 'c'] }
    );
    assert.equal(solo.done, false);
    assert.deepEqual(solo.litSites, ['2010']);

    // 3 người nhưng 2 người cùng 1 trụ → thiếu trụ thứ 3
    const dupSite = evaluateCoop(
      denDa,
      {
        a: { site: '1010', at: t },
        b: { site: '1010', at: t + 500 },
        c: { site: '1054', at: t + 1000 },
      },
      { now: t + 1000, teamUids: ['a', 'b', 'c'] }
    );
    assert.equal(dupSite.done, false);

    // Ca 5: Người ngoài đội bấm trụ thứ 3 không được tính
    const withOutsider = evaluateCoop(
      denDa,
      {
        a: { site: '1010', at: t },
        b: { site: '1054', at: t + 500 },
        outsider: { site: '2010', at: t + 1000 },
      },
      { now: t + 1000, teamUids: ['a', 'b'] }
    );
    assert.equal(withOutsider.done, false);
    assert.equal(withOutsider.litSites.includes('2010'), false);
    assert.equal(withOutsider.participants.includes('outsider'), false);

    // acts rỗng / null
    const empty = evaluateCoop(denDa, null, { now: t, teamUids: ['a', 'b', 'c'] });
    assert.deepEqual(empty, { done: false, participants: [], litSites: [] });
  });

  test('Ca 6 & Ca 7: dayKey theo giờ Việt Nam (UTC+7), coopClaimId và coopAvailable', async () => {
    const { COOP_CHALLENGES, dayKey, coopClaimId, coopAvailable } = await loadCoopLogic();
    const denDa = COOP_CHALLENGES.find((c) => c.id === 'coop-den-da');
    const ruong = COOP_CHALLENGES.find((c) => c.id === 'coop-ruong-dong-tam');

    const vnNewDay = Date.parse('2026-12-02T17:30:00Z'); // 00:30 ngày 2026-12-03 UTC+7
    const vnBeforeMidnight = Date.parse('2026-12-02T16:59:59Z'); // 23:59:59 ngày 2026-12-02 UTC+7
    assert.equal(dayKey(vnNewDay), '2026-12-03');
    assert.equal(dayKey(vnBeforeMidnight), '2026-12-02');
    assert.equal(coopClaimId('coop-den-da', vnNewDay), 'coop-den-da~2026-12-03');

    assert.equal(coopAvailable(ruong, 1), false);
    assert.equal(coopAvailable(ruong, 2), true);
    assert.equal(coopAvailable(denDa, 2), false);
    assert.equal(coopAvailable(denDa, 3), true);
    assert.equal(coopAvailable(null, 4), false);
  });
});

describe('T24 · coopService qua memoryStore & hàm thuần applyOnlineReward', () => {
  test('Ca 8 & Ca 9: A, B kích hoạt Rương Đồng Tâm → chỉ 1 người commitResult true; claim lần 2 cùng ngày trả null; listClaims đối soát', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const { COOP_CHALLENGES, COOP_RESULT_COOLDOWN_MS, evaluateCoop, coopClaimId } = await loadCoopLogic();

    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const b = createOnline({ store: be.client('uidB') });
    await a.profile.ensureProfile({ name: 'An Nhiên' });
    await b.profile.ensureProfile({ name: 'Bình Minh' });

    const teamId = await a.teams.create('An Nhiên');
    await a.teams.invite('uidB');
    await b.teams.accept(teamId);

    const ruong = COOP_CHALLENGES.find((c) => c.id === 'coop-ruong-dong-tam');
    const roomId = 'kp-1';

    let watched = null;
    const off = a.coop.watch(roomId, ruong.id, (s) => { watched = s; });
    await be.flush();

    await a.coop.activate(roomId, ruong.id, 'trai');
    be.advance(2000);
    await b.coop.activate(roomId, ruong.id, 'phai');
    await be.flush();

    assert.ok(watched?.acts?.uidA, 'watch phải nhận act của uidA');
    assert.ok(watched?.acts?.uidB, 'watch phải nhận act của uidB');

    const ev = evaluateCoop(ruong, watched.acts, {
      now: be.client('uidA').now(),
      teamUids: ['uidA', 'uidB'],
    });
    assert.equal(ev.done, true);
    assert.deepEqual(ev.participants, ['uidA', 'uidB']);

    // Transaction: người đầu tiên ghi được (true), người thứ 2 bị hủy trong cooldown (false)
    const cA = await a.coop.commitResult(roomId, ruong, ev, teamId);
    const cB = await b.coop.commitResult(roomId, ruong, ev, teamId);
    assert.equal(cA, true);
    assert.equal(cB, false);

    const savedRes = be.dump(`online/coop/${roomId}/${ruong.id}/result`);
    assert.equal(savedRes.team, teamId);
    assert.equal(savedRes.participants.uidA, true);
    assert.equal(savedRes.participants.uidB, true);

    // Ca 9: Claim lần 1 thành công, lần 2 cùng ngày trả null
    const expectedClaimId = coopClaimId(ruong.id, be.client('uidA').now());
    const claim1 = await a.coop.claim(roomId, ruong);
    assert.ok(claim1, 'lần claim đầu phải trả biên nhận');
    assert.equal(claim1.claimId, expectedClaimId);
    assert.deepEqual(claim1.reward, { coins: 30, exp: 20 });

    const savedClaim = be.dump(`online/rewardClaims/uidA/${expectedClaimId}`);
    assert.equal(savedClaim.kind, 'coop');
    assert.equal(savedClaim.room, roomId);
    assert.equal(savedClaim.challenge, ruong.id);

    const claim2 = await a.coop.claim(roomId, ruong);
    assert.equal(claim2, null, 'claim lần 2 cùng claimId phải trả null (không ném lỗi)');

    const myClaims = await a.coop.listClaims();
    assert.deepEqual(myClaims, [expectedClaimId]);

    // Hết cooldown 60 s có thể commitResult lượt mới
    be.advance(COOP_RESULT_COOLDOWN_MS + 1);
    const cNext = await b.coop.commitResult(roomId, ruong, ev, teamId);
    assert.equal(cNext, true);

    // Khách chưa đăng nhập bị từ chối activate
    const guest = createOnline({ store: be.client(null) });
    await assert.rejects(() => guest.coop.activate(roomId, ruong.id, 'trai'), /not_signed_in/);

    off();
  });

  test('Ca 10: applyOnlineReward (export trong useHarborProgress.js) cộng 30 Xu/20 EXP lần 1 và trả undefined lần 2', async () => {
    const { applyOnlineReward } = await loadProgress();
    assert.equal(typeof applyOnlineReward, 'function', 'useHarborProgress.js phải export có tên applyOnlineReward');

    const base = { name: 'An Nhiên', coins: 10, exp: 5, harborProgress: { lighthouseLit: true } };
    const claimId = 'coop-den-da~2026-12-03';
    const reward = { coins: 30, exp: 20 };

    const granted = applyOnlineReward(base, claimId, reward);
    assert.ok(granted && typeof granted === 'object', 'lần 1 phải trả bản ghi người chơi mới');
    assert.equal(granted.coins, 40);
    assert.equal(granted.exp, 25);
    assert.equal(granted.name, 'An Nhiên', 'không được làm mất trường cũ của người chơi');
    assert.equal(granted.harborProgress?.lighthouseLit, true, 'không được làm mất harborProgress cũ');
    assert.ok(typeof granted.onlineReceipts?.[claimId] === 'number' && granted.onlineReceipts[claimId] > 0);

    // Lần 2 cùng claimId → undefined để hủy Firebase runTransaction
    const dup = applyOnlineReward(granted, claimId, reward);
    assert.equal(dup, undefined, 'lần 2 cùng claimId phải trả undefined');

    // claimId khác trong cùng ngày → cộng tiếp và giữ nguyên biên nhận cũ
    const granted2 = applyOnlineReward(granted, 'coop-ruong-dong-tam~2026-12-03', reward);
    assert.equal(granted2.coins, 70);
    assert.equal(granted2.exp, 45);
    assert.ok(granted2.onlineReceipts[claimId]);
    assert.ok(granted2.onlineReceipts['coop-ruong-dong-tam~2026-12-03']);

    // Hồ sơ rỗng/null lần đầu → không âm Xu/EXP
    const fresh = applyOnlineReward(null, claimId, reward);
    assert.equal(fresh.coins, 30);
    assert.equal(fresh.exp, 20);
  });

  test('Mô phỏng headless theo bước thời gian cố định (delta = 50 ms): 3 đồng đội tiến tới 3 Trụ Đèn Đá và nhận thưởng đúng 1 lần', async () => {
    const { createMemoryBackend } = await loadMemoryStore();
    const { createOnline } = await loadTransport();
    const { COOP_CHALLENGES, coopSiteNear, evaluateCoop } = await loadCoopLogic();
    const { applyOnlineReward } = await loadProgress();

    const be = createMemoryBackend();
    const uids = ['uidA', 'uidB', 'uidC'];
    const clients = {};
    for (const u of uids) {
      clients[u] = createOnline({ store: be.client(u) });
      await clients[u].profile.ensureProfile({ name: u });
    }
    const teamId = await clients.uidA.teams.create('uidA');
    await clients.uidA.teams.invite('uidB');
    await clients.uidA.teams.invite('uidC');
    await clients.uidB.teams.accept(teamId);
    await clients.uidC.teams.accept(teamId);

    const denDa = COOP_CHALLENGES.find((c) => c.id === 'coop-den-da');
    const roomId = 'kp-1';
    const wallets = {
      uidA: { coins: 0, exp: 0 },
      uidB: { coins: 0, exp: 0 },
      uidC: { coins: 0, exp: 0 },
    };

    // Bắt đầu cách mỗi trụ 2.5 m (dọc hướng walkable) và bước tiến 0.05 s/bước với tốc độ 1.5 m/s
    const actors = denDa.sites.map((site, i) => ({
      uid: uids[i],
      target: site,
      x: site.x,
      z: site.z + (i === 0 ? 1.8 : i === 1 ? 2.4 : 3.0),
      activated: false,
    }));

    const STEP_MS = 50;
    const SPEED = 1.5; // m/s
    let committedBy = null;

    for (let step = 0; step < 160; step += 1) {
      be.advance(STEP_MS);
      const dt = STEP_MS / 1000;
      for (const actor of actors) {
        const dz = actor.target.z - actor.z;
        const move = Math.sign(dz) * Math.min(Math.abs(dz), SPEED * dt);
        actor.z += move;
        // Bất biến: không rơi khỏi phạm vi bản đồ 140×140
        assert.ok(Math.abs(actor.x) <= 70 && Math.abs(actor.z) <= 70, 'nhân vật rời khỏi bản đồ');

        if (!actor.activated) {
          const near = coopSiteNear(actor.x, actor.z);
          if (near && near.challenge.id === denDa.id && near.site.id === actor.target.id) {
            actor.activated = true;
            await clients[actor.uid].coop.activate(roomId, denDa.id, near.site.id);
          }
        }
      }

      const acts = be.dump(`online/coop/${roomId}/${denDa.id}/acts`) || {};
      const ev = evaluateCoop(denDa, acts, { now: be.client('uidA').now(), teamUids: uids });
      if (ev.done && !committedBy) {
        for (const u of uids) {
          const ok = await clients[u].coop.commitResult(roomId, denDa, ev, teamId);
          if (ok) committedBy = u;
        }
        // Cả 3 nhận thưởng và thử nhận lặp lần 2 để kiểm chống nhận trùng
        for (const u of uids) {
          const c1 = await clients[u].coop.claim(roomId, denDa);
          assert.ok(c1, `${u} phải claim được thưởng`);
          wallets[u] = applyOnlineReward(wallets[u], c1.claimId, c1.reward);
          assert.equal(await clients[u].coop.claim(roomId, denDa), null);
          assert.equal(applyOnlineReward(wallets[u], c1.claimId, c1.reward), undefined);
        }
      }
    }

    assert.ok(committedBy, 'mô phỏng phải hoàn thành thử thách trong cửa sổ 10 s');
    for (const u of uids) {
      assert.equal(wallets[u].coins, 30, `${u} phải nhận đúng 30 Xu`);
      assert.equal(wallets[u].exp, 20, `${u} phải nhận đúng 20 EXP`);
      assert.ok(wallets[u].coins >= 0 && wallets[u].exp >= 0, 'Xu/EXP không được âm');
    }
  });
});

describe('T24 · Kiểm tra tĩnh rules coop/rewardClaims, CoopSites.jsx & ngân sách vẽ', () => {
  test('database.rules.json có nhánh online.coop (cooldown 60000) và online.rewardClaims (kind coop, 600000)', () => {
    const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'database.rules.json'), 'utf8'));
    const online = json.rules?.online;

    assert.ok(online?.coop, 'thiếu nhánh online.coop');
    const coopText = JSON.stringify(online.coop);
    assert.ok(coopText.includes('coop-[a-z-]+'), 'rules online.coop phải kiểm regex challengeId /^coop-[a-z-]+$/');
    assert.ok(coopText.includes('60000'), 'rules online.coop phải kiểm cooldown 60000 ms');
    assert.ok(coopText.includes('participants'), 'rules online.coop.result phải kiểm participants');

    assert.ok(online?.rewardClaims, 'thiếu nhánh online.rewardClaims');
    const claimsText = JSON.stringify(online.rewardClaims);
    assert.ok(claimsText.includes('!data.exists()'), 'rewardClaims chỉ được tạo một lần (!data.exists())');
    assert.ok(claimsText.includes('600000'), 'rewardClaims phải kiểm result/at > now - 600000');
    assert.ok(claimsText.includes('participants'), 'rewardClaims phải đối chiếu result/participants/{uid}');
  });

  test('CoopSites.jsx dùng InstancedMesh + mergeGeometries, có dispose(), tắt castShadow và không cấp phát trong useFrame', () => {
    const logicPath = path.join(SRC_DIR, 'online/logic/coop.js');
    const sitesPath = path.join(SRC_DIR, 'game/world/CoopSites.jsx');
    const voyagePath = path.join(SRC_DIR, 'game/world/Voyage.jsx');
    const progressPath = path.join(SRC_DIR, 'game/progress/useHarborProgress.js');

    assert.equal(fs.existsSync(logicPath), true, 'thiếu online/logic/coop.js');
    assert.equal(fs.existsSync(sitesPath), true, 'thiếu game/world/CoopSites.jsx');

    const logicSrc = fs.readFileSync(logicPath, 'utf8');
    assert.doesNotMatch(logicSrc, /from\s+['"](firebase|react|three)/, 'online/logic/coop.js phải là logic thuần');

    const sitesSrc = fs.readFileSync(sitesPath, 'utf8');
    assert.match(sitesSrc, /instancedMesh/i, 'CoopSites.jsx phải dùng InstancedMesh cho vòng sáng');
    assert.match(sitesSrc, /mergeGeometries/, 'CoopSites.jsx phải gộp hình học Rương Đồng Tâm bằng mergeGeometries');
    assert.match(sitesSrc, /\.dispose\s*\(/, 'CoopSites.jsx phải dispose() geometry/material khi unmount');
    assert.doesNotMatch(sitesSrc, /castShadow\s*=\s*\{?\s*true\s*\}?/, 'CoopSites.jsx không được bật castShadow');

    const voyageSrc = fs.readFileSync(voyagePath, 'utf8');
    assert.match(voyageSrc, /CoopSites/, 'Voyage.jsx phải gắn CoopSites');

    const progressSrc = fs.readFileSync(progressPath, 'utf8');
    assert.match(progressSrc, /grantOnlineReward/, 'useHarborProgress.js phải cung cấp grantOnlineReward');
  });
});
