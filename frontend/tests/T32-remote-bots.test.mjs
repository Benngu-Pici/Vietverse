// T32 — Hiển thị người chơi khác trong cảnh 3D (InstancedMesh, nhãn tên, bong bóng chat) + ?debug&bots=N.
// Spec: docs/specs/T32.md (mục 1–8).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TELEPORT_SPOTS_V2, walkable } from '../src/game/world/terrain.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '../src');

const loadBots = () => import('../src/online/logic/bots.js');
const loadInterp = () => import('../src/online/logic/interpolation.js');

describe('T32 · Logic thuần bots & mô phỏng headless trên địa hình V2 thật', () => {
  test('Ca 1: createRng(42) tất định, mọi giá trị trong [0, 1)', async () => {
    const { createRng } = await loadBots();
    const r1 = createRng(42);
    const r2 = createRng(42);
    const r3 = createRng(99);

    const seq1 = Array.from({ length: 10 }, () => r1());
    const seq2 = Array.from({ length: 10 }, () => r2());
    const seq3 = Array.from({ length: 10 }, () => r3());

    assert.deepEqual(seq1, seq2);
    assert.notDeepEqual(seq1, seq3);
    for (const n of seq1) {
      assert.ok(typeof n === 'number' && n >= 0 && n < 1, `giá trị RNG ngoài [0,1): ${n}`);
    }
  });

  test('Ca 2: createBots(7) tạo bot-1..bot-7 tất định theo seed, tốc độ 1.2–2.0 m/s', async () => {
    const { createBots } = await loadBots();
    const opt = { seed: 1, center: { x: 0, z: 3.5 }, walkable };

    const bots1 = createBots(7, opt);
    const bots2 = createBots(7, opt);

    assert.equal(bots1.length, 7);
    assert.deepEqual(
      bots1.map((b) => b.uid),
      ['bot-1', 'bot-2', 'bot-3', 'bot-4', 'bot-5', 'bot-6', 'bot-7']
    );
    assert.deepEqual(
      bots1.map((b) => b.name),
      ['Lữ khách 1', 'Lữ khách 2', 'Lữ khách 3', 'Lữ khách 4', 'Lữ khách 5', 'Lữ khách 6', 'Lữ khách 7']
    );
    assert.deepEqual(bots1, bots2, 'cùng seed phải tạo đúng cùng waypoints và thuộc tính');

    for (const b of bots1) {
      assert.equal(typeof b.color, 'string');
      assert.ok(b.color.length > 0);
      assert.ok(b.speed >= 1.2 && b.speed <= 2.0, `tốc độ ${b.speed} ngoài [1.2, 2.0]`);
      assert.ok(Array.isArray(b.waypoints) && b.waypoints.length >= 1);
    }
  });

  test('Ca 3: mô phỏng 60 giây (bước 500 ms) — cả 7 bot luôn đứng trên ô walkable thật trên cả 5 vùng', async () => {
    const { createBots, botPose } = await loadBots();

    // Trung tâm Làng Bến (spec Ca 3: t = 0..60000 bước 500 ms)
    const langBots = createBots(7, { seed: 1, center: { x: 0, z: 3.5 }, walkable });
    for (const bot of langBots) {
      for (let t = 0; t <= 60000; t += 500) {
        const pose = botPose(bot, t);
        assert.equal(pose.aboard, false);
        assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.z) && Number.isFinite(pose.facing));
        assert.equal(
          walkable(pose.x, pose.z),
          true,
          `${bot.uid} tại t=${t} đứng ngoài walkable: (${pose.x.toFixed(2)}, ${pose.z.toFixed(2)})`
        );
      }
    }

    // Kiểm tra thêm ở cả 5 điểm dịch chuyển V2 (và đảm bảo tất cả 7 bot đều thật sự di chuyển, không kẹt 1 mốc)
    for (const spot of TELEPORT_SPOTS_V2) {
      const regionBots = createBots(7, { seed: 1, center: { x: spot.x, z: spot.z }, walkable });
      assert.equal(regionBots.length, 7);
      for (const bot of regionBots) {
        assert.ok(bot.waypoints.length >= 2, `vùng ${spot.id} · ${bot.uid} bị thiếu mốc (${bot.waypoints.length})`);
        const p0 = botPose(bot, 0);
        const p2 = botPose(bot, 2000);
        assert.ok(Math.hypot(p2.x - p0.x, p2.z - p0.z) > 0.5, `vùng ${spot.id} · ${bot.uid} đứng yên không đi`);
        for (let t = 0; t <= 10000; t += 500) {
          const pose = botPose(bot, t);
          assert.equal(
            walkable(pose.x, pose.z),
            true,
            `vùng ${spot.id} · ${bot.uid} tại t=${t} rơi khỏi walkable`
          );
        }
      }
    }

    // Trường hợp biên: chỉ 1 điểm duy nhất walkable → bot đứng yên tại center, không treo vòng lặp
    const tinyWalkable = (x, z) => Math.hypot(x, z - 3.5) < 0.1;
    const stuckBots = createBots(2, { seed: 5, center: { x: 0, z: 3.5 }, walkable: tinyWalkable });
    assert.equal(stuckBots.length, 2);
    const p = botPose(stuckBots[0], 5000);
    assert.equal(tinyWalkable(p.x, p.z), true);
  });

  test('Ca 4: createBots kẹp số lượng trong [0, 7]', async () => {
    const { createBots } = await loadBots();
    const opt = { seed: 1, center: { x: 0, z: 3.5 }, walkable };
    assert.equal(createBots(20, opt).length, 7);
    assert.equal(createBots(-1, opt).length, 0);
    assert.equal(createBots(0, opt).length, 0);
  });

  test('Ca 5: parseBotsQuery chỉ bật khi có ?debug và kẹp trong [0, 7]', async () => {
    const { parseBotsQuery } = await loadBots();
    assert.equal(parseBotsQuery('?debug&bots=3'), 3);
    assert.equal(parseBotsQuery('?bots=3'), 0);
    assert.equal(parseBotsQuery('?debug&bots=abc'), 0);
    assert.equal(parseBotsQuery('?debug&bots=99'), 7);
    assert.equal(parseBotsQuery('?debug&bots=-4'), 0);
    assert.equal(parseBotsQuery('?debug&tp=lang&bots=7'), 7);
    assert.equal(parseBotsQuery(''), 0);
  });

  test('Ca 6: botPose liên tục (bước 100 ms cách nhau ≤ 0.2 m) và tương thích với InterpBuffer 4 Hz', async () => {
    const { createBots, botPose } = await loadBots();
    const { createInterpBuffer } = await loadInterp();
    const bots = createBots(7, { seed: 3, center: { x: 0, z: 3.5 }, walkable });

    for (const bot of bots) {
      let prev = botPose(bot, 0);
      for (let t = 100; t <= 20000; t += 100) {
        const cur = botPose(bot, t);
        const dist = Math.hypot(cur.x - prev.x, cur.z - prev.z);
        assert.ok(dist <= 0.2 + 1e-6, `${bot.uid} nhảy ${dist.toFixed(4)} m trong 100 ms tại t=${t}`);
        prev = cur;
      }
    }

    // Mô phỏng đẩy mẫu botPose ở 4 Hz vào InterpBuffer rồi lấy mẫu 60 Hz trong 5 s
    const buf = createInterpBuffer();
    const bot0 = bots[0];
    for (let t = 0; t <= 5000; t += 250) {
      const p = botPose(bot0, t);
      buf.push({ t, x: p.x, z: p.z, f: p.facing, a: 0 });
    }
    for (let t = 500; t <= 5000; t += 50) {
      const s = buf.sample(t);
      assert.ok(s, `mẫu nội suy không được null tại t=${t}`);
      assert.ok(Math.abs(s.x) <= 70 && Math.abs(s.z) <= 70, 'bot nội suy không được rơi khỏi bản đồ');
    }
  });
});

describe('T32 · Kiểm tra tĩnh RemotePlayers, RemoteLabels, useRoom & ngân sách vẽ', () => {
  test('RemotePlayers.jsx dùng InstancedMesh + mergeGeometries, tắt castShadow, có dispose()', () => {
    const filePath = path.join(SRC_DIR, 'game/actors/RemotePlayers.jsx');
    assert.equal(fs.existsSync(filePath), true, 'thiếu game/actors/RemotePlayers.jsx');
    const src = fs.readFileSync(filePath, 'utf8');
    assert.match(src, /instancedMesh/i, 'RemotePlayers phải dùng InstancedMesh');
    assert.match(src, /mergeGeometries/, 'RemotePlayers phải gộp hình học thân+đầu bằng mergeGeometries');
    assert.match(src, /frustumCulled/, 'RemotePlayers phải cấu hình frustumCulled={false}');
    assert.match(src, /\.dispose\s*\(/, 'RemotePlayers phải giải phóng geometry/material khi unmount');
    assert.doesNotMatch(src, /castShadow\s*=\s*\{?\s*true\s*\}?/, 'RemotePlayers không được bật castShadow');
  });

  test('RemoteLabels.jsx, useRoom.js, Voyage.jsx và game.css được nối đầy đủ', () => {
    const labelsPath = path.join(SRC_DIR, 'game/ui/RemoteLabels.jsx');
    const hookPath = path.join(SRC_DIR, 'online/hooks/useRoom.js');
    const voyagePath = path.join(SRC_DIR, 'game/world/Voyage.jsx');
    const cssPath = path.join(SRC_DIR, 'game/game.css');

    assert.equal(fs.existsSync(labelsPath), true, 'thiếu game/ui/RemoteLabels.jsx');
    assert.equal(fs.existsSync(hookPath), true, 'thiếu online/hooks/useRoom.js');

    const labelsSrc = fs.readFileSync(labelsPath, 'utf8');
    assert.match(labelsSrc, /requestAnimationFrame/, 'RemoteLabels phải cập nhật vị trí qua requestAnimationFrame');
    assert.match(labelsSrc, /harbor-remote-label/, 'RemoteLabels phải dùng class harbor-remote-label');

    const voyageSrc = fs.readFileSync(voyagePath, 'utf8');
    assert.match(voyageSrc, /RemotePlayers/, 'Voyage.jsx phải gắn RemotePlayers khi có prop remote');

    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    assert.match(cssSrc, /\.harbor-remote-label\b/, 'game.css phải định nghĩa .harbor-remote-label');
  });

  test('Hồi quy UI T32: .harbor-room-debug nằm trong DebugOverlay theo luồng bình thường (không đè nút TP)', () => {
    const overlaySrc = fs.readFileSync(path.join(SRC_DIR, 'game/ui/DebugOverlay.jsx'), 'utf8');
    assert.match(overlaySrc, /roomLine\s*=\s*null/, 'DebugOverlay phải hỗ trợ prop roomLine = null tương thích ngược');
    assert.match(overlaySrc, /className="harbor-room-debug"/, 'DebugOverlay phải render .harbor-room-debug trong khối overlay');

    const cssSrc = fs.readFileSync(path.join(SRC_DIR, 'game/game.css'), 'utf8');
    const ruleMatch = cssSrc.match(/\.harbor-room-debug\s*\{([^}]*)\}/);
    assert.ok(ruleMatch, 'game.css phải có khối .harbor-room-debug');
    assert.doesNotMatch(ruleMatch[1], /position\s*:\s*(absolute|fixed)/, '.harbor-room-debug không được định vị tuyệt đối gây đè nút TP');
  });
});
