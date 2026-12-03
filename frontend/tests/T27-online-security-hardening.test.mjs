// T27 — Hoàn thiện & an toàn online: kiểm tĩnh rules, rà database.rules.json,
// firebase.json, bảng kiểm thử 3 tài khoản, nút Báo cáo/Chặn và playtest --online-perf.
// Spec: docs/specs/T27.md (mục 1–6).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '../src');
const RULES_PATH = path.join(REPO_ROOT, 'database.rules.json');
const CHECK_RULES_SCRIPT = path.join(REPO_ROOT, 'scripts', 'check-rules.mjs');

const loadCheckRules = () => import('../../scripts/check-rules.mjs');

function readRealRules() {
  return JSON.parse(fs.readFileSync(RULES_PATH, 'utf8'));
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function listJsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJsFiles(full));
    else if (/\.(?:m?js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function writeTempRules(obj, prefix = 't27-rules-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const file = path.join(dir, 'rules.json');
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), 'utf8');
  return {
    file,
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

describe('T27 · Kiểm tĩnh rules (scripts/check-rules.mjs & database.rules.json)', () => {
  test('Ca 1: scripts/check-rules.mjs xuất đủ API, chỉ dùng built-in Node, database.rules.json đạt 0 error và CLI thoát 0', async () => {
    const mod = await loadCheckRules();
    assert.equal(typeof mod.checkRules, 'function', 'phải xuất hàm checkRules');
    assert.equal(typeof mod.walkRules, 'function', 'phải xuất hàm walkRules');
    assert.ok(Array.isArray(mod.EXPECTED_PATHS), 'phải xuất mảng EXPECTED_PATHS');

    // Chỉ dùng node:fs, node:path, node:url (không cài thư viện ngoài).
    const scriptSrc = fs.readFileSync(CHECK_RULES_SCRIPT, 'utf8');
    const imports = [...scriptSrc.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const spec of imports) {
      assert.ok(
        ['node:fs', 'node:path', 'node:url'].includes(spec),
        `scripts/check-rules.mjs chỉ được import node:fs, node:path, node:url (gặp: ${spec})`
      );
    }

    // Kiểm walkRules duyệt đúng mọi nút object với pathArray.
    const visited = [];
    mod.walkRules(
      { a: { b: { '.validate': 'true' }, '.indexOn': ['x'] }, c: true },
      (_node, p) => {
        assert.ok(Array.isArray(p), 'walkRules phải truyền pathArray dạng mảng');
        visited.push(p.join('/'));
      },
      []
    );
    assert.ok(visited.includes('a'), 'walkRules phải duyệt nút a');
    assert.ok(visited.includes('a/b'), 'walkRules phải duyệt nút a/b');

    // EXPECTED_PATHS chứa đủ 30 đường dẫn bắt buộc theo spec mục 1 (dạng mảng khóa).
    assert.ok(mod.EXPECTED_PATHS.length >= 30, `EXPECTED_PATHS phải có ít nhất 30 đường dẫn (hiện ${mod.EXPECTED_PATHS.length})`);
    for (const p of mod.EXPECTED_PATHS) {
      assert.ok(Array.isArray(p) && p.every((k) => typeof k === 'string'), 'mỗi mục EXPECTED_PATHS phải là mảng chuỗi khóa');
    }
    const expectedJoined = new Set(mod.EXPECTED_PATHS.map((p) => p.join('/')));
    for (const req of [
      'online/config',
      'online/profiles/$uid',
      'online/friendCodes/$code',
      'online/presence/$uid',
      'online/friendRequests',
      'online/friendRequestsSent',
      'online/friends/$uid',
      'online/blocks/$uid',
      'online/chat/region',
      'online/chat/team',
      'online/dm',
      'online/dmIndex',
      'online/dmRead',
      'online/chatMeta',
      'online/reports',
      'online/admins',
      'online/rooms/$room/seats',
      'online/rooms/$room/players',
      'online/teams',
      'online/teamOf',
      'online/teamInbox',
      'online/coop',
      'online/rewardClaims/$uid',
      'online/lobbies',
      'online/matches/$match/seats',
      'online/matches/$match/players',
      'online/matches/$match/scores',
      'online/matches/$match/result',
      'online/matches/$match/answers',
      'online/leaderboards/$type',
    ]) {
      assert.ok(expectedJoined.has(req), `EXPECTED_PATHS thiếu đường dẫn bắt buộc: ${req}`);
    }

    // Kiểm database.rules.json thật đạt 0 lỗi mức error.
    const realRules = readRealRules();
    const issues = mod.checkRules(realRules);
    assert.ok(Array.isArray(issues), 'checkRules phải trả mảng RuleIssue');
    const errors = issues.filter((i) => i.level === 'error');
    assert.deepEqual(
      errors,
      [],
      `database.rules.json không được còn lỗi mức error:\n${errors.map((e) => `${e.code} ${e.path}: ${e.message}`).join('\n')}`
    );

    // Chạy CLI trực tiếp phải thoát 0.
    const cli = spawnSync(process.execPath, [CHECK_RULES_SCRIPT], { cwd: REPO_ROOT, encoding: 'utf8' });
    assert.equal(cli.status, 0, `node scripts/check-rules.mjs phải thoát 0 (thực tế ${cli.status}):\n${cli.stdout}\n${cli.stderr}`);
  });

  test('Ca 2: R01 (thiếu rules.online / > 256 KB), R02 (.read/.write = true trừ online/config/.read), R03 (config/admins .write), R04 (ghi ẩn danh)', async () => {
    const { checkRules } = await loadCheckRules();

    // R01: thiếu rules.online
    const noOnline = checkRules({ rules: {} });
    assert.ok(noOnline.some((i) => i.code === 'R01' && i.level === 'error'), 'thiếu rules.online phải báo R01');

    // R01: file > 256 KB qua CLI
    const oversized = { rules: { online: { pad: { '.validate': 'a'.repeat(270_000) } } } };
    const tmpBig = writeTempRules(oversized, 't27-big-');
    try {
      const cliBig = spawnSync(process.execPath, [CHECK_RULES_SCRIPT, tmpBig.file], { cwd: REPO_ROOT, encoding: 'utf8' });
      assert.equal(cliBig.status, 1, 'file rules > 256 KB phải làm CLI thoát 1');
      assert.match(cliBig.stdout + cliBig.stderr, /\bR01\b/, 'output CLI phải nêu mã R01 khi vượt 256 KB');
    } finally {
      tmpBig.cleanup();
    }

    // R02: .write: true và .read: "true"; ngoại lệ online/config/.read === true
    const r02Write = checkRules({ rules: { online: { x: { '.write': true } } } });
    assert.ok(r02Write.some((i) => i.code === 'R02' && i.level === 'error'), '.write: true phải báo R02');

    const r02ReadStr = checkRules({ rules: { online: { x: { '.read': 'true' } } } });
    assert.ok(r02ReadStr.some((i) => i.code === 'R02' && i.level === 'error'), '.read: "true" phải báo R02');

    const cfgAllowed = checkRules({ rules: { online: { config: { '.read': true, '.write': false } } } });
    assert.equal(
      cfgAllowed.some((i) => i.code === 'R02' && i.path.includes('config')),
      false,
      'online/config/.read === true là ngoại lệ hợp lệ, không được báo R02'
    );

    // R03: online/config/.write !== false và online/admins/.write cho phép ghi
    const badCfgWrite = checkRules({ rules: { online: { config: { '.read': true, '.write': 'auth != null' } } } });
    assert.ok(badCfgWrite.some((i) => i.code === 'R03' && i.level === 'error'), 'online/config/.write != false phải báo R03');

    const badAdminsWrite = checkRules({
      rules: { online: { config: { '.read': true, '.write': false }, admins: { '.write': 'auth != null' } } },
    });
    assert.ok(badAdminsWrite.some((i) => i.code === 'R03' && i.level === 'error'), 'online/admins/.write cho ghi phải báo R03');

    // R04: .write không có auth.uid / auth != null
    const anonWrite = checkRules({
      rules: { online: { config: { '.read': true, '.write': false }, x: { '.write': 'newData.exists()' } } },
    });
    assert.ok(anonWrite.some((i) => i.code === 'R04' && i.level === 'error'), '.write không kiểm auth phải báo R04');
  });

  test('Ca 3: R05 — nút có ≥ 2 khóa con cố định + .validate nhưng thiếu $other (.validate: false)', async () => {
    const { checkRules } = await loadCheckRules();

    const missingOther = checkRules({
      rules: {
        online: {
          item: {
            '.validate': "newData.hasChildren(['a', 'b'])",
            a: { '.validate': 'newData.isNumber()' },
            b: { '.validate': 'newData.isBoolean()' },
          },
        },
      },
    });
    assert.ok(
      missingOther.some((i) => i.code === 'R05' && i.level === 'error' && i.path.includes('item')),
      'nút có ≥ 2 khóa cố định và .validate nhưng thiếu $other phải báo R05'
    );

    const wrongOther = checkRules({
      rules: {
        online: {
          item: {
            '.validate': "newData.hasChildren(['a', 'b'])",
            a: { '.validate': 'newData.isNumber()' },
            b: { '.validate': 'newData.isBoolean()' },
            $other: { '.validate': true },
          },
        },
      },
    });
    assert.ok(
      wrongOther.some((i) => i.code === 'R05' && i.level === 'error' && i.path.includes('item')),
      '$other có .validate !== false vẫn phải báo R05'
    );

    const okOther = checkRules({
      rules: {
        online: {
          item: {
            '.validate': "newData.hasChildren(['a', 'b'])",
            a: { '.validate': 'newData.isNumber()' },
            b: { '.validate': 'newData.isBoolean()' },
            $other: { '.validate': false },
          },
        },
      },
    });
    assert.equal(
      okOther.some((i) => i.code === 'R05' && i.path.includes('item')),
      false,
      'có $other với .validate: false thì không báo R05'
    );
  });

  test('Ca 4: R06 — các trường mốc thời gian (at, hb, updatedAt, lastSeen, lastMessageAt, phaseAt) phải kiểm now; createdAt miễn trừ', async () => {
    const { checkRules } = await loadCheckRules();
    const tsKeys = ['at', 'hb', 'updatedAt', 'lastSeen', 'lastMessageAt', 'phaseAt'];
    const node = { createdAt: { '.validate': 'newData.isNumber()' } };
    for (const k of tsKeys) node[k] = { '.validate': 'newData.isNumber()' };

    const issues = checkRules({ rules: { online: { sample: node } } });
    for (const k of tsKeys) {
      assert.ok(
        issues.some((i) => i.code === 'R06' && i.level === 'error' && i.path.includes(k)),
        `nút ${k} thiếu kiểm now phải báo R06`
      );
    }
    assert.equal(
      issues.some((i) => i.code === 'R06' && i.path.includes('createdAt')),
      false,
      'createdAt không nằm trong danh sách kiểm R06'
    );
  });

  test('Ca 5: R07 — mọi .validate chứa isString() phải kèm giới hạn length', async () => {
    const { checkRules } = await loadCheckRules();
    const issues = checkRules({
      rules: {
        online: {
          badStr: { '.validate': 'newData.isString()' },
          okStr: { '.validate': 'newData.isString() && newData.val().length <= 32' },
        },
      },
    });
    assert.ok(
      issues.some((i) => i.code === 'R07' && i.level === 'error' && i.path.includes('badStr')),
      '.validate: "newData.isString()" không có length phải báo R07'
    );
    assert.equal(
      issues.some((i) => i.code === 'R07' && i.path.includes('okStr')),
      false,
      '.validate có cả isString() và length không được báo R07'
    );
  });

  test('Ca 6: R08 (thiếu nhánh EXPECTED_PATHS như online/lobbies) & R09 (thiếu .indexOn nameKey/best)', async () => {
    const { checkRules } = await loadCheckRules();

    // R08: xóa online/lobbies khỏi bản sao rules thật
    const cloneMissingLobby = deepClone(readRealRules());
    delete cloneMissingLobby.rules.online.lobbies;
    const r08 = checkRules(cloneMissingLobby).filter((i) => i.code === 'R08' && i.level === 'error');
    assert.ok(
      r08.some((i) => i.path.includes('online/lobbies')),
      `xóa online/lobbies phải báo R08 nêu đúng đường dẫn online/lobbies (nhận: ${JSON.stringify(r08)})`
    );

    // R09: xóa .indexOn ở online/profiles
    const cloneNoProfileIdx = deepClone(readRealRules());
    delete cloneNoProfileIdx.rules.online.profiles['.indexOn'];
    assert.ok(
      checkRules(cloneNoProfileIdx).some((i) => i.code === 'R09' && i.level === 'error' && i.path.includes('profiles')),
      'thiếu .indexOn nameKey ở online/profiles phải báo R09'
    );

    // R09: xóa .indexOn ở online/leaderboards/$type
    const cloneNoLbIdx = deepClone(readRealRules());
    delete cloneNoLbIdx.rules.online.leaderboards.$type['.indexOn'];
    assert.ok(
      checkRules(cloneNoLbIdx).some((i) => i.code === 'R09' && i.level === 'error' && i.path.includes('leaderboards')),
      'thiếu .indexOn best ở online/leaderboards/$type phải báo R09'
    );
  });

  test('Ca 7: W01 (còn $legacy), W02 (nhánh gốc khác online ghi auth != null trơn) và CLI mã thoát 0 / --strict thoát 1', async () => {
    const { checkRules } = await loadCheckRules();

    // Clone rules thật, bảo đảm có $legacy để test W01 & CLI --strict độc lập với việc có legacy file hay chưa
    const withLegacy = deepClone(readRealRules());
    withLegacy.rules.$legacy = { '.read': 'auth != null', '.write': 'auth != null' };
    const issues = checkRules(withLegacy);
    assert.equal(
      issues.filter((i) => i.level === 'error').length,
      0,
      'bản sao rules thật có $legacy không được có lỗi mức error'
    );
    assert.ok(
      issues.some((i) => i.code === 'W01' && i.level === 'warn'),
      'còn $legacy phải báo W01 mức warn'
    );

    // W02: nhánh gốc khác online có .write === "auth != null"
    const withOpenRoot = deepClone(readRealRules());
    delete withOpenRoot.rules.$legacy;
    withOpenRoot.rules.legacyPlayers = { '.read': 'auth != null', '.write': 'auth != null' };
    assert.ok(
      checkRules(withOpenRoot).some((i) => i.code === 'W02' && i.level === 'warn'),
      'nhánh gốc khác online có .write: "auth != null" phải báo W02 mức warn'
    );

    // CLI với file tạm có $legacy: mặc định thoát 0, thêm --strict thoát 1
    const tmp = writeTempRules(withLegacy, 't27-warn-');
    try {
      const normal = spawnSync(process.execPath, [CHECK_RULES_SCRIPT, tmp.file], { cwd: REPO_ROOT, encoding: 'utf8' });
      assert.equal(normal.status, 0, `CLI chỉ có warn phải thoát 0 (thực tế ${normal.status}):\n${normal.stdout}\n${normal.stderr}`);
      assert.match(normal.stdout + normal.stderr, /\bW01\b/, 'CLI phải in cảnh báo W01');

      const strict = spawnSync(process.execPath, [CHECK_RULES_SCRIPT, tmp.file, '--strict'], { cwd: REPO_ROOT, encoding: 'utf8' });
      assert.equal(strict.status, 1, `CLI với --strict khi có warn phải thoát 1 (thực tế ${strict.status})`);
    } finally {
      tmp.cleanup();
    }
  });

  test('Ca 8: R10 — mọi .matches(...) phải có neo đầu-cuối /^...$/', async () => {
    const { checkRules } = await loadCheckRules();
    const issues = checkRules({
      rules: {
        online: {
          unanchored: { '.read': 'auth != null && $x.matches(/kp-/)' },
          noEnd: { '.validate': 'newData.val().matches(/^kp-/)' },
          noStart: { '.validate': 'newData.val().matches(/kp-$/)' },
          anchored: { '.validate': 'newData.val().matches(/^kp-[1-9]$/)' },
        },
      },
    });
    for (const bad of ['unanchored', 'noEnd', 'noStart']) {
      assert.ok(
        issues.some((i) => i.code === 'R10' && i.level === 'error' && i.path.split('/').includes(bad)),
        `regex thiếu neo ở ${bad} phải báo R10`
      );
    }
    assert.equal(
      issues.some((i) => i.code === 'R10' && i.path.split('/').includes('anchored')),
      false,
      'regex có đủ /^...$/ không được báo R10'
    );
  });
});

describe('T27 · Kiểm tra tĩnh cấu hình, an toàn UI, ranh giới import, checklist & playtest', () => {
  test('Ca 9: firebase.json có database.rules = "database.rules.json" và giữ nguyên hosting.public = "frontend/dist"', () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'firebase.json'), 'utf8'));
    assert.equal(cfg?.database?.rules, 'database.rules.json', 'firebase.json phải khai báo database.rules = "database.rules.json"');
    assert.equal(cfg?.hosting?.public, 'frontend/dist', 'firebase.json phải giữ nguyên hosting.public = "frontend/dist"');
  });

  test('Ca 10: đủ nút & lời gọi Báo cáo và Chặn trong FriendsPanel, ChatPanel, RemoteLabels, MatchLobby', () => {
    const targets = [
      'components/online/FriendsPanel.jsx',
      'components/online/ChatPanel.jsx',
      'game/ui/RemoteLabels.jsx',
      'components/online/MatchLobby.jsx',
    ];
    for (const rel of targets) {
      const src = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
      assert.match(src, /\b(?:on)?report\s*\(/i, `${rel} thiếu lời gọi báo cáo (report() / onReport())`);
      assert.match(src, /\b(?:on)?block\s*\(/i, `${rel} thiếu lời gọi chặn (block() / onBlock())`);
      assert.match(src, /Báo cáo/, `${rel} thiếu nhãn nút "Báo cáo"`);
      assert.match(src, /Chặn/, `${rel} thiếu nhãn nút "Chặn"`);
    }
  });

  test('Ca 11: ranh giới import — online/logic & online/transport không import firebase/react; chỉ firebaseStore chứa firebase/database', () => {
    const pureDirs = [
      path.join(SRC_DIR, 'online/logic'),
      path.join(SRC_DIR, 'online/transport'),
    ];
    for (const dir of pureDirs) {
      for (const file of listJsFiles(dir)) {
        const rel = path.relative(REPO_ROOT, file);
        const src = fs.readFileSync(file, 'utf8');
        assert.doesNotMatch(
          src,
          /\b(?:from\s+|import\s*\(\s*)['"]firebase(?:\/[^'"]*)?['"]/,
          `${rel} không được import từ 'firebase...'`
        );
        assert.doesNotMatch(
          src,
          /\b(?:from\s+|import\s*\(\s*)['"]react(?:\/[^'"]*)?['"]/,
          `${rel} không được import từ 'react'`
        );
      }
    }

    const allOnlineFiles = listJsFiles(path.join(SRC_DIR, 'online'));
    const fbDbFiles = allOnlineFiles
      .filter((f) => fs.readFileSync(f, 'utf8').includes('firebase/database'))
      .map((f) => path.relative(SRC_DIR, f).replace(/\\/g, '/'));
    assert.deepEqual(
      fbDbFiles,
      ['online/store/firebaseStore.js'],
      `chỉ duy nhất online/store/firebaseStore.js được chứa 'firebase/database' trong frontend/src/online/ (thực tế: ${JSON.stringify(fbDbFiles)})`
    );
  });

  test('Ca 12: docs/ONLINE_TEST_CHECKLIST.md tồn tại, đủ ≥ 8 nhóm (## ), có PERMISSION_DENIED, lệnh deploy rules và bảng ánh xạ', () => {
    const checklistPath = path.join(REPO_ROOT, 'docs/ONLINE_TEST_CHECKLIST.md');
    assert.equal(fs.existsSync(checklistPath), true, 'thiếu file docs/ONLINE_TEST_CHECKLIST.md');
    const md = fs.readFileSync(checklistPath, 'utf8');
    const headings = md.match(/^##\s+.+/gm) || [];
    assert.ok(headings.length >= 8, `docs/ONLINE_TEST_CHECKLIST.md phải có ≥ 8 nhóm tiêu đề "## " (hiện ${headings.length})`);
    assert.ok(md.includes('PERMISSION_DENIED'), 'docs/ONLINE_TEST_CHECKLIST.md phải chứa chuỗi PERMISSION_DENIED');
    assert.ok(
      md.includes('firebase deploy --only database'),
      'docs/ONLINE_TEST_CHECKLIST.md phải ghi chú lệnh "firebase deploy --only database"'
    );
    for (const targetPath of ['online/profiles', 'online/rooms', 'online/matches', 'online/rewardClaims']) {
      assert.ok(md.includes(targetPath), `docs/ONLINE_TEST_CHECKLIST.md phải có mục thử ghi / ánh xạ cho ${targetPath}`);
    }
  });

  test('Ca 12b: scripts/playtest-harbor.mjs hỗ trợ cờ --online-perf (5 vùng + bots=7 + mprace + rò bộ nhớ + bước ?offline CDP)', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'scripts/playtest-harbor.mjs'), 'utf8');
    assert.ok(src.includes('--online-perf'), 'scripts/playtest-harbor.mjs phải hỗ trợ cờ --online-perf');
    assert.ok(src.includes('bots=7'), 'chế độ --online-perf phải đo kịch bản bots=7');
    assert.ok(src.includes('mprace'), 'chế độ --online-perf phải đo kịch bản cho-noi&bots=7&mprace');
    assert.match(src, /\?offline/, 'chế độ --online-perf phải kiểm thử /game3d?offline');
    assert.ok(src.includes('Network.requestWillBeSent'), 'bước offline phải lắng nghe CDP Network.requestWillBeSent');
    assert.match(
      src,
      /Network\.webSocket(?:Created|FrameSent)/,
      'bước offline phải lắng nghe sự kiện WebSocket của CDP'
    );
    assert.match(src, /geometr|Buffer/i, 'chế độ --online-perf phải đo rò bộ nhớ geometry sau 3 vòng ra/vào');
  });

  test('Ca 13 (bổ sung QA): toàn vẹn biến $ / cú pháp database.rules.json, nhánh tùy chọn duel và payload báo cáo từ FriendsPanel', async () => {
    const { checkRules } = await loadCheckRules();
    const realRules = readRealRules();

    // 1. Mọi biểu thức .read/.write/.validate dưới rules.online đều có biến $ được khai báo ở tổ tiên.
    const unbound = [];
    const inspect = (node, p = [], vars = new Set()) => {
      if (!node || typeof node !== 'object' || Array.isArray(node)) return;
      for (const [k, v] of Object.entries(node)) {
        if (k.startsWith('.')) {
          if (typeof v === 'string') {
            const cleaned = v
              .replace(/'(?:\\.|[^'])*'/g, "''")
              .replace(/\/(?:\\.|[^/\n])+\/[a-z]*/g, '//');
            for (const m of cleaned.matchAll(/\$[A-Za-z_][A-Za-z0-9_]*/g)) {
              if (!vars.has(m[0])) unbound.push(`${p.join('/')}/${k}: ${m[0]}`);
            }
          }
        } else {
          const nextVars = new Set(vars);
          if (k.startsWith('$')) nextVars.add(k);
          inspect(v, [...p, k], nextVars);
        }
      }
    };
    inspect(realRules.rules.online, ['online']);
    assert.deepEqual(unbound, [], `database.rules.json có biến $ chưa khai báo: ${unbound.join(', ')}`);

    // Kiểm tra cụ thể nhánh dmIndex/$uid/$peer dùng $peer và chặn $other.
    const dmPeer = realRules.rules.online.dmIndex?.$uid?.$peer;
    assert.ok(dmPeer, 'online/dmIndex/$uid phải dùng biến $peer');
    assert.ok(dmPeer['.write'].includes('$peer'), 'dmIndex/$uid/$peer/.write phải tham chiếu $peer');
    assert.equal(dmPeer.$other?.['.validate'], false, 'dmIndex/$uid/$peer phải có $other/.validate === false');

    // 2. Nhánh tùy chọn online/matches/$match/duel: chưa có thì bỏ qua, có mà sai thì bắt lỗi.
    const withBadDuel = deepClone(realRules);
    withBadDuel.rules.online.matches.$match.duel = { '.write': true };
    assert.ok(
      checkRules(withBadDuel).some((i) => i.code === 'R02' && i.path.includes('duel')),
      'nhánh tùy chọn duel khi có mặt phải được kiểm R02'
    );
    const withNonObjDuel = deepClone(realRules);
    withNonObjDuel.rules.online.matches.$match.duel = true;
    assert.ok(
      checkRules(withNonObjDuel).some((i) => i.code === 'R08' && i.path.includes('duel')),
      'nhánh tùy chọn duel không phải object phải báo R08'
    );

    // 3. Nút Báo cáo mới trong FriendsPanel gọi online.chat.report({ target, channel:'friends', text, reason:'other' })
    //    và bản ghi tạo ra đáp ứng đủ schema + giới hạn độ dài trong database.rules.json.
    const { createMemoryBackend } = await import('../src/online/store/memoryStore.js');
    const { createOnline } = await import('../src/online/transport/index.js');
    const be = createMemoryBackend();
    const a = createOnline({ store: be.client('uidA') });
    const reportId = await a.chat.report({
      target: 'uidB',
      channel: 'friends',
      text: 'Bình Minh',
      reason: 'other',
    });
    const rec = be.dump(`online/reports/uidA/${reportId}`);
    assert.ok(rec, 'report từ FriendsPanel phải lưu bản ghi vào online/reports/uidA');
    assert.equal(rec.target, 'uidB');
    assert.equal(rec.channel, 'friends');
    assert.equal(rec.messageId, '');
    assert.equal(rec.text, 'Bình Minh');
    assert.equal(rec.reason, 'other');
    assert.equal(typeof rec.at, 'number');
    assert.deepEqual(Object.keys(rec).sort(), ['at', 'channel', 'messageId', 'reason', 'target', 'text']);
  });
});
