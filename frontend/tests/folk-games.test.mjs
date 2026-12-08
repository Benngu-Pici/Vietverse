// Sảnh Hội Làng & 4 trò chơi dân gian: kiểm luật thuần, không cần trình duyệt.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/game/folk/rng.js';
import {
  FOLK_GAMES, LOBBY, LOBBY_OBSTACLES, LOBBY_SPAWN, PAD_RADIUS, PORTAL_DWELL_MS,
  createPortalTracker, folkClaimId, isInLobby, lobbyToWorld, padAt, readFolkRecords, recordFolkResult, resolveLobbyMove,
} from '../src/game/folk/folkGames.js';
import {
  applyEvent, beginTurn, chooseAiMove, cloneGame, createGame, legalMoves, playMove, scoreOf, totalStones,
} from '../src/game/folk/oAnQuan.js';
import {
  GAY_LEN, KHANG_TURNS, STRIKE_ZONE, aiShot, flick, heightAt, idealStrikeTime, needleAt, shotDistance, strikeQuality,
} from '../src/game/folk/danhKhang.js';
import {
  DOCTOR_SPEED, RR_ARENA, RR_DIALOGUE, RR_SECONDS, RR_SPACING, createChain, createDoctor, headPlan, moveDoctor, stepChain, tailCaught,
} from '../src/game/folk/rongRan.js';
import {
  BM_ARENA, GOATS, createGoats, createSeeker, guessOptions, moveSeeker, releaseGoat, stepGoats, tryCatch,
} from '../src/game/folk/bitMat.js';

const WORLD_LIMIT = 80;
const TERRAIN_HALF = 70;

describe('Sảnh Hội Làng', () => {
  test('sảnh nằm trong giới hạn đồng bộ nhưng cách đảo > 45 m', () => {
    for (const [lx, lz] of [[-LOBBY.radius, -LOBBY.radius], [LOBBY.radius, LOBBY.radius]]) {
      const w = lobbyToWorld(lx, lz);
      assert.ok(Math.abs(w.x) <= WORLD_LIMIT && Math.abs(w.z) <= WORLD_LIMIT);
    }
    // Điểm đi được gần nhất của quần đảo nằm trong ô vuông ±TERRAIN_HALF → khoảng cách tới mép sảnh.
    const corner = Math.hypot(LOBBY.x - 0, LOBBY.z - 46) - LOBBY.radius; // Chợ Nổi (0, 46)
    assert.ok(corner > 45, `sảnh quá gần Chợ Nổi: ${corner}`);
    assert.ok(LOBBY.x - LOBBY.radius > TERRAIN_HALF - 10);
    assert.ok(isInLobby(LOBBY.x, LOBBY.z));
    assert.ok(!isInLobby(0, 3.5));
  });

  test('4 bệ khác nhau, không đè vật cản, nằm trong sân, không trùng điểm xuất hiện', () => {
    assert.equal(FOLK_GAMES.length, 4);
    assert.equal(new Set(FOLK_GAMES.map((g) => g.id)).size, 4);
    for (const g of FOLK_GAMES) {
      assert.ok(Math.hypot(g.pad.x, g.pad.z) + PAD_RADIUS < LOBBY.radius);
      for (const o of LOBBY_OBSTACLES) assert.ok(Math.hypot(g.pad.x - o.x, g.pad.z - o.z) > o.r + PAD_RADIUS);
      assert.equal(padAt(g.pad.x, g.pad.z)?.id, g.id);
      assert.ok(g.howTo.length >= 3);
    }
    assert.equal(padAt(LOBBY_SPAWN.x, LOBBY_SPAWN.z), null);
  });

  test('đứng đủ 5 giây mới truyền tống, bước ra là đếm lại, chỉ bắn một lần', () => {
    const t = createPortalTracker();
    const pad = FOLK_GAMES[2].pad;
    assert.equal(t.update(pad.x, pad.z, 1000).ready, false);
    assert.equal(t.update(pad.x, pad.z, 1000 + PORTAL_DWELL_MS - 1).ready, false);
    assert.ok(t.update(pad.x, pad.z, 1000 + PORTAL_DWELL_MS - 1).progress < 1);
    const fire = t.update(pad.x, pad.z, 1000 + PORTAL_DWELL_MS);
    assert.equal(fire.ready, true);
    assert.equal(fire.game.id, FOLK_GAMES[2].id);
    assert.equal(t.update(pad.x, pad.z, 1000 + PORTAL_DWELL_MS + 50).ready, false, 'không bắn lại');
    // ra khỏi bệ rồi vào lại: đếm từ đầu
    assert.equal(t.update(0, 6, 9000).game, null);
    assert.equal(t.update(pad.x, pad.z, 9100).progress, 0);
    // chuyển thẳng sang bệ khác: đếm lại
    const other = FOLK_GAMES[0].pad;
    const r = t.update(other.x, other.z, 9200);
    assert.equal(r.game.id, FOLK_GAMES[0].id);
    assert.equal(r.progress, 0);
  });

  test('va chạm sảnh giữ người trong sân và ra khỏi gốc đa', () => {
    const out = resolveLobbyMove(30, 0);
    assert.ok(Math.hypot(out.x, out.z) <= LOBBY.radius);
    const tree = LOBBY_OBSTACLES[0];
    const p = resolveLobbyMove(tree.x + 0.1, tree.z);
    assert.ok(Math.hypot(p.x - tree.x, p.z - tree.z) >= tree.r);
  });

  test('kỷ lục cục bộ & mã nhận thưởng theo ngày', () => {
    const mem = new Map();
    const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
    recordFolkResult('danh-khang', { win: false, score: 12 }, storage);
    const r = recordFolkResult('danh-khang', { win: true, score: 30 }, storage);
    assert.deepEqual(r, { played: 2, wins: 1, best: 30 });
    assert.equal(readFolkRecords(storage)['danh-khang'].best, 30);
    assert.equal(folkClaimId('o-an-quan', '2026-12-08'), 'folk-o-an-quan~2026-12-08');
    assert.deepEqual(readFolkRecords({ getItem: () => '{bad' }), {});
  });
});

describe('Ô Ăn Quan', () => {
  test('bàn mới: 50 dân + 2 quan, người chơi có 10 nước', () => {
    const s = createGame();
    assert.equal(totalStones(s), 50 + 20);
    assert.equal(legalMoves(s).length, 10);
    assert.equal(legalMoves(s, 1).length, 0);
  });

  test('rải đúng một viên mỗi ô và mất lượt khi gặp ô quan', () => {
    const s = createGame();
    // Ô 1 rải sang phải: 2,3,4,5,6(quan) — ô kế tiếp 7 có sỏi → bốc 7 rải tiếp …
    const { state, events } = playMove(s, 5, 1);
    assert.equal(events[0].type, 'pick');
    assert.equal(state.turn, 1);
    assert.equal(totalStones(state), totalStones(s), 'không mất/sinh sỏi');
  });

  test('ăn ô sau một ô trống và ăn chuỗi', () => {
    const s = createGame();
    for (const c of s.cells) { c.dan = 0; }
    s.cells[0].quan = 1; s.cells[6].quan = 1;
    s.cells[1].dan = 1; // rải 1 viên vào ô 2
    // ô 3 trống, ô 4 có 3 → ăn; ô 5 trống, ô 6 (quan) có → ăn tiếp
    s.cells[4].dan = 3;
    s.cells[7].dan = 1; // để bên kia còn sỏi
    const { state, events, gained } = playMove(s, 1, 1);
    const caps = events.filter((e) => e.type === 'capture');
    assert.deepEqual(caps.map((e) => e.cell), [4, 6]);
    assert.equal(gained, 3 + 10);
    assert.equal(state.cells[6].quan, 0);
  });

  test('hai ô trống liền nhau thì dừng, không ăn', () => {
    const s = createGame();
    for (const c of s.cells) c.dan = 0;
    s.cells[1].dan = 1;
    s.cells[8].dan = 2;
    const { events, gained } = playMove(s, 1, 1);
    assert.equal(events.at(-1).reason, 'two-empty');
    assert.equal(gained, 0);
  });

  test('không được bốc ô của đối phương, ô trống hay ô quan', () => {
    const s = createGame();
    assert.throws(() => playMove(s, 8, 1), /not_your_cell/);
    assert.throws(() => playMove(s, 0, 1), /not_your_cell/);
    s.cells[2].dan = 0;
    assert.throws(() => playMove(s, 2, 1), /empty_cell/);
  });

  test('hết sỏi bên mình thì rải lại 5 viên, thiếu thì vay', () => {
    const s = createGame();
    for (const i of [1, 2, 3, 4, 5]) s.cells[i].dan = 0;
    s.captured[0].dan = 2;
    s.captured[1].dan = 9;
    const { state, events } = beginTurn(s);
    assert.equal(events[0].type, 'refill');
    assert.equal(events[0].borrowed, 3);
    assert.equal(state.debt[0], 3);
    assert.equal(state.captured[1].dan, 6);
    // điểm tính cả nợ: bên vay bị trừ, bên cho vay được cộng lại
    assert.equal(scoreOf(state, 1), 6 + 3);
  });

  test('phát lại events từng bước ra đúng trạng thái mới; ván AI-vs-AI luôn kết thúc và bảo toàn sỏi', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const rng = createRng(seed);
      let s = createGame({ turn: seed % 2 });
      const total = totalStones(s);
      let turns = 0;
      while (!s.over && turns < 400) {
        const pre = beginTurn(s);
        let view = cloneGame(s);
        for (const ev of pre.events) applyEvent(view, ev);
        s = pre.state;
        assert.deepEqual(view.cells, s.cells);
        if (s.over) break;
        const m = chooseAiMove(s, { rng, level: seed % 3 ? 'vua' : 'de' });
        assert.ok(m, 'phải có nước đi');
        const res = playMove(s, m.cell, m.dir);
        view = { ...cloneGame(s), hand: 0 };
        for (const ev of res.events) applyEvent(view, ev);
        assert.deepEqual(view.cells, res.state.cells, `seed ${seed}`);
        assert.deepEqual(view.captured, res.state.captured);
        assert.equal(view.hand, 0);
        s = res.state;
        assert.equal(totalStones(s), total);
        turns += 1;
      }
      assert.ok(s.over, `ván seed ${seed} chưa kết thúc`);
      assert.ok([0, 1, 'draw'].includes(s.winner));
    }
  });

  test('AI ưu tiên ăn quan khi có thể', () => {
    const s = createGame({ turn: 1 });
    for (const c of s.cells) c.dan = 0;
    s.cells[9].dan = 1; // 9 rải ngược vào 8, ô 7 trống, ô 6 có quan → ăn quan
    s.cells[11].dan = 1;
    s.cells[2].dan = 1; // bên kia còn sỏi
    const m = chooseAiMove(s, { rng: () => 0, level: 'vua' });
    assert.ok(playMove(s, m.cell, m.dir).gained >= 10);
  });
});

describe('Đánh Khăng', () => {
  test('kim lực chạy 0→1→0', () => {
    assert.equal(needleAt(0), 0);
    assert.ok(Math.abs(needleAt(0.8) - 1) < 1e-9);
    assert.ok(Math.abs(needleAt(1.6)) < 1e-9);
  });

  test('hất mạnh bay cao hơn và lâu hơn; luôn có thời điểm rơi qua vùng đánh', () => {
    const lo = flick(0);
    const hi = flick(1);
    assert.ok(hi.peak > lo.peak && hi.airTime > lo.airTime);
    assert.ok(lo.peak > STRIKE_ZONE.min, 'hất yếu nhất vẫn tới vùng đánh');
    for (const p of [0, 0.3, 0.7, 1]) {
      const f = flick(p);
      assert.ok(Math.abs(heightAt(f, f.airTime)) < 1e-9);
      const t = idealStrikeTime(f);
      if (f.peak >= STRIKE_ZONE.ideal) {
        assert.ok(t > 0 && t < f.airTime);
        assert.ok(strikeQuality(f, t).q >= 0.95);
      }
    }
  });

  test('đánh hụt cho 0 điểm, đánh chuẩn cho điểm cao hơn', () => {
    const f = flick(0.8);
    assert.equal(strikeQuality(f, f.airTime + 0.1).q, 0);
    assert.equal(strikeQuality(f, f.v0 / 6).q, 0, 'đỉnh quá cao, với không tới');
    assert.deepEqual(shotDistance(0.8, 0), { distance: 0, points: 0 });
    const good = shotDistance(0.8, 1);
    const weak = shotDistance(0.8, 0.3);
    assert.ok(good.points > weak.points);
    assert.equal(good.points, Math.round(good.distance / GAY_LEN));
  });

  test('AI dân làng cho điểm trong khoảng hợp lý', () => {
    const rng = createRng(7);
    let sum = 0;
    for (let i = 0; i < KHANG_TURNS * 100; i += 1) {
      const s = aiShot(rng);
      assert.ok(s.points >= 0 && s.points < 40);
      sum += s.points;
    }
    const avg = sum / 300;
    assert.ok(avg > 8 && avg < 25, `trung bình ${avg}`);
  });
});

describe('Rồng Rắn Lên Mây', () => {
  test('lời đối đáp xen kẽ và kết bằng "Tha hồ mà đuổi"', () => {
    assert.equal(RR_DIALOGUE.at(-1).text, 'Tha hồ mà đuổi!');
    for (const line of RR_DIALOGUE) {
      if (line.who === 'thay') assert.ok(line.options[line.answer]);
      else assert.ok(line.text);
    }
  });

  test('đoàn giữ khoảng cách, ở trong sân; đứng yên thì không bắt được đuôi', () => {
    const chain = createChain();
    const doctor = createDoctor();
    for (let i = 0; i < RR_SECONDS * 30; i += 1) {
      stepChain(chain, headPlan(chain, doctor), 1 / 30);
      moveDoctor(doctor, 0, 0, 1 / 30, chain);
      assert.ok(!tailCaught(chain, doctor));
    }
    for (let i = 1; i < chain.length; i += 1) {
      const d = Math.hypot(chain[i].x - chain[i - 1].x, chain[i].z - chain[i - 1].z);
      assert.ok(d <= RR_SPACING + 1e-6);
    }
    for (const n of chain) assert.ok(Math.hypot(n.x, n.z) <= RR_ARENA);
  });

  test('thầy thuốc vòng tránh khéo vẫn bắt được đuôi trong 45 giây (đa số hạt giống)', () => {
    let wins = 0;
    let fastest = Infinity;
    for (let seed = 1; seed <= 20; seed += 1) {
      const rng = createRng(seed);
      const chain = createChain();
      const doctor = createDoctor();
      doctor.x = (rng() - 0.5) * 6;
      let side = rng() < 0.5 ? 1 : -1;
      for (let i = 0; i < RR_SECONDS * 30; i += 1) {
        const tail = chain.at(-1);
        const head = chain[0];
        let mx = tail.x - doctor.x;
        let mz = tail.z - doctor.z;
        const dh = Math.hypot(head.x - doctor.x, head.z - doctor.z);
        if (dh < 1.6) {
          // né sang một bên quanh đầu rồng
          const l = Math.hypot(mx, mz) || 1;
          mx = mx / l + side * (-mz / l) * 1.4;
          mz = mz / l + side * (mx / l) * 1.4;
          if (rng() < 0.01) side = -side;
        }
        stepChain(chain, headPlan(chain, doctor), 1 / 30);
        moveDoctor(doctor, mx, mz, 1 / 30, chain, DOCTOR_SPEED);
        if (tailCaught(chain, doctor)) {
          wins += 1;
          fastest = Math.min(fastest, i / 30);
          break;
        }
      }
    }
    assert.ok(wins >= 10, `chỉ thắng ${wins}/20`);
    assert.ok(fastest > 2, 'không được dễ tới mức bắt ngay');
  });
});

describe('Bịt Mắt Bắt Dê', () => {
  test('dê ở trong sân, phát tiếng định kỳ, chạy tránh khi bị áp sát', () => {
    const rng = createRng(3);
    const goats = createGoats(rng);
    const seeker = createSeeker();
    const heard = new Map();
    for (let i = 0; i < 60 * 30; i += 1) {
      for (const g of stepGoats(goats, seeker, 1 / 30, rng)) heard.set(g.id, (heard.get(g.id) || 0) + 1);
      for (const g of goats) assert.ok(Math.hypot(g.x, g.z) <= BM_ARENA);
    }
    for (const g of GOATS) assert.ok((heard.get(g.id) || 0) >= 10, `${g.name} quá im lặng`);
  });

  test('chỉ chộp được bạn trong tầm tay phía trước; đoán tên có đáp án đúng', () => {
    const rng = createRng(5);
    const goats = createGoats(rng);
    const seeker = createSeeker();
    for (const g of goats) { g.x = 5; g.z = 5; }
    goats[1].x = 0; goats[1].z = 0.9; // trước mặt (facing 0 = +Z)
    seeker.facing = 0;
    assert.equal(tryCatch(seeker, goats)?.id, goats[1].id);
    seeker.facing = Math.PI; // quay lưng
    assert.equal(tryCatch(seeker, goats), null);
    const opts = guessOptions(goats[1], rng);
    assert.equal(opts.length, 3);
    assert.ok(opts.some((o) => o.id === goats[1].id));
    assert.equal(new Set(opts.map((o) => o.id)).size, 3);
    releaseGoat(goats[1], seeker);
    assert.ok(Math.hypot(goats[1].x - seeker.x, goats[1].z - seeker.z) > 4);
    assert.equal(tryCatch(seeker, goats), null, 'vừa thả thì chưa bắt lại ngay');
  });

  test('người bắt di chuyển và không ra khỏi sân', () => {
    const s = createSeeker();
    for (let i = 0; i < 200; i += 1) moveSeeker(s, 1, 0, 0.05);
    assert.ok(Math.hypot(s.x, s.z) <= BM_ARENA);
    assert.ok(Math.abs(s.facing - Math.PI / 2) < 1e-9);
  });
});
