// T27 — Kiểm tĩnh Firebase RTDB Security Rules (không cần emulator / firebase-tools).
// Chạy: node scripts/check-rules.mjs [đường-dẫn=database.rules.json] [--strict]
// In từng vấn đề "MÃ  đường/dẫn  mô tả"; thoát 1 nếu có lỗi (error), 0 nếu chỉ có cảnh báo (warn);
// --strict coi cảnh báo là lỗi. Spec: docs/specs/T27.md mục 1.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** @typedef {{ code:string, level:'error'|'warn', path:string, message:string }} RuleIssue */

const MAX_BYTES = 256 * 1024;
const TIMESTAMP_KEYS = new Set(['at', 'hb', 'updatedAt', 'lastSeen', 'lastMessageAt', 'phaseAt']);

/** Đường bắt buộc phải có trong rules (tên biến `$` lấy đúng theo database.rules.json). */
export const EXPECTED_PATHS = [
  ['online', 'config'],
  ['online', 'profiles', '$uid'],
  ['online', 'friendCodes', '$code'],
  ['online', 'presence', '$uid'],
  ['online', 'friendRequests'],
  ['online', 'friendRequestsSent'],
  ['online', 'friends', '$uid'],
  ['online', 'blocks', '$uid'],
  ['online', 'chat', 'region'],
  ['online', 'chat', 'team'],
  ['online', 'dm'],
  ['online', 'dmIndex'],
  ['online', 'dmRead'],
  ['online', 'chatMeta'],
  ['online', 'reports'],
  ['online', 'admins'],
  ['online', 'rooms', '$room', 'seats'],
  ['online', 'rooms', '$room', 'players'],
  ['online', 'teams'],
  ['online', 'teamOf'],
  ['online', 'teamInbox'],
  ['online', 'coop'],
  ['online', 'rewardClaims', '$uid'],
  ['online', 'lobbies'],
  ['online', 'matches', '$match', 'seats'],
  ['online', 'matches', '$match', 'players'],
  ['online', 'matches', '$match', 'scores'],
  ['online', 'matches', '$match', 'result'],
  ['online', 'matches', '$match', 'answers'],
  ['online', 'leaderboards', '$type'],
];

/** Nhánh tùy chọn: chỉ kiểm khi đã có (T35 — Ghép Thẻ Đối Kháng). */
const OPTIONAL_PATHS = [['online', 'matches', '$match', 'duel']];

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Duyệt cây: gọi fn(node, pathArray) cho mọi nút object (bỏ qua khóa `.xxx`).
 * @param {object} node @param {(node:object, path:string[]) => void} fn @param {string[]} [path]
 */
export function walkRules(node, fn, path = []) {
  if (!isPlainObject(node)) return;
  fn(node, path);
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('.')) continue;
    if (isPlainObject(child)) walkRules(child, fn, [...path, key]);
  }
}

function getAt(root, keys) {
  let cur = root;
  for (const k of keys) {
    if (!isPlainObject(cur) || !(k in cur)) return undefined;
    cur = cur[k];
  }
  return cur;
}

const isTrue = (v) => v === true || (typeof v === 'string' && v.trim() === 'true');
const isFalse = (v) => v === false || (typeof v === 'string' && v.trim() === 'false');
const indexHas = (idx, field) => (Array.isArray(idx) ? idx.includes(field) : idx === field);

/** Trả mọi regex literal trong `.matches(...)`; `null` cho lời gọi không phải literal. */
function matchesPatterns(expr) {
  const out = [];
  let i = expr.indexOf('.matches(');
  while (i !== -1) {
    const rest = expr.slice(i + '.matches('.length);
    const m = /^\s*\/((?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\[\n])*)\/[a-z]*\s*\)/.exec(rest);
    out.push(m ? m[1] : null);
    i = expr.indexOf('.matches(', i + 1);
  }
  return out;
}

function byteLength(obj) {
  const text = JSON.stringify(obj) ?? '';
  return new TextEncoder().encode(text).length;
}

/**
 * Kiểm tĩnh rules. @param {object} rules JSON đã parse (có khóa gốc `rules`)
 * @returns {RuleIssue[]}
 */
export function checkRules(rules) {
  /** @type {RuleIssue[]} */
  const issues = [];
  const add = (code, level, p, message) => {
    issues.push({ code, level, path: Array.isArray(p) ? p.join('/') : String(p), message });
  };

  const root = isPlainObject(rules) ? rules.rules : undefined;
  const online = isPlainObject(root) ? root.online : undefined;

  // R01 — có rules.online, kích thước < 256 KB.
  if (!isPlainObject(online)) {
    add('R01', 'error', 'online', 'thiếu nhánh rules.online');
  }
  const size = byteLength(rules);
  if (size >= MAX_BYTES) {
    add('R01', 'error', '', `rules quá lớn: ${size} byte (giới hạn < ${MAX_BYTES})`);
  }

  // W01 / W02 — nhánh gốc ngoài online.
  if (isPlainObject(root)) {
    if ('$legacy' in root) {
      add('W01', 'warn', '$legacy', 'còn khối $legacy (rules dữ liệu cũ chưa gộp — cần database.rules.legacy.json)');
    }
    for (const [key, child] of Object.entries(root)) {
      if (key === 'online' || key === '$legacy' || key.startsWith('.')) continue;
      if (!isPlainObject(child)) continue;
      const w = child['.write'];
      if (typeof w === 'string' && w.trim() === 'auth != null') {
        add('W02', 'warn', key, '.write là "auth != null" trơn: ai đăng nhập cũng ghi được dữ liệu cũ');
      }
    }
  }

  if (!isPlainObject(online)) return issues;

  // R03 — config chỉ đọc, admins không ghi từ client.
  const config = online.config;
  if (!isPlainObject(config) || config['.write'] !== false) {
    add('R03', 'error', 'online/config', 'online/config/.write phải là false');
  }
  if (isPlainObject(online.admins)) {
    walkRules(online.admins, (node, p) => {
      if ('.write' in node && node['.write'] !== false) {
        add('R03', 'error', ['online', 'admins', ...p], 'online/admins không được cho client ghi (.write phải false hoặc bỏ trống)');
      }
    });
  }

  walkRules(online, (node, rel) => {
    const p = ['online', ...rel];
    const pathStr = p.join('/');
    const last = rel[rel.length - 1];

    // R02 — không có .read/.write = true (trừ online/config/.read).
    for (const op of ['.read', '.write']) {
      if (!(op in node) || !isTrue(node[op])) continue;
      if (op === '.read' && pathStr === 'online/config') continue;
      add('R02', 'error', `${pathStr}/${op}`, `${op} không được là true`);
    }

    // R04 — .write phải ràng buộc auth.
    const w = node['.write'];
    if (typeof w === 'string' && !isTrue(w) && !isFalse(w)) {
      if (!w.includes('auth.uid') && !/auth\s*!=\s*null/.test(w)) {
        add('R04', 'error', `${pathStr}/.write`, '.write phải chứa auth.uid hoặc auth != null (không cho ghi ẩn danh)');
      }
    }

    // R05 — ≥ 2 khóa cố định + .validate ⇒ cần $other/.validate === false.
    const fixed = Object.keys(node).filter((k) => !k.startsWith('$') && !k.startsWith('.'));
    if (fixed.length >= 2 && '.validate' in node) {
      const other = node.$other;
      if (!isPlainObject(other) || !isFalse(other['.validate'])) {
        add('R05', 'error', pathStr, 'thiếu $other với .validate: false để chặn trường lạ');
      }
    }

    // R06 — mốc thời gian phải so với now.
    if (last && TIMESTAMP_KEYS.has(last)) {
      const v = node['.validate'];
      if (typeof v !== 'string' || !/\bnow\b/.test(v)) {
        add('R06', 'error', pathStr, `trường mốc thời gian "${last}" phải kiểm .validate với now`);
      }
    }

    // R07 — isString() phải kèm length.
    const v = node['.validate'];
    if (typeof v === 'string' && v.includes('isString()') && !v.includes('length')) {
      add('R07', 'error', `${pathStr}/.validate`, 'chuỗi phải có giới hạn độ dài (length)');
    }
  });

  // R10 — mọi .matches( phải neo /^...$/ (kiểm cả .read/.write/.validate).
  walkRules(online, (node, rel) => {
    const pathStr = ['online', ...rel].join('/');
    for (const op of ['.read', '.write', '.validate']) {
      const expr = node[op];
      if (typeof expr !== 'string' || !expr.includes('.matches(')) continue;
      for (const pat of matchesPatterns(expr)) {
        if (pat === null) {
          add('R10', 'error', `${pathStr}/${op}`, '.matches( phải dùng regex literal /^...$/');
        } else if (!pat.startsWith('^') || !pat.endsWith('$')) {
          add('R10', 'error', `${pathStr}/${op}`, `regex /${pat}/ phải neo đầu-cuối /^...$/`);
        }
      }
    }
  });

  // R08 — đường bắt buộc tồn tại.
  const rulesRoot = { online };
  for (const keys of EXPECTED_PATHS) {
    if (!isPlainObject(getAt(rulesRoot, keys))) {
      add('R08', 'error', keys.join('/'), 'thiếu nhánh rules bắt buộc');
    }
  }
  for (const keys of OPTIONAL_PATHS) {
    const parent = getAt(rulesRoot, keys.slice(0, -1));
    if (isPlainObject(parent) && keys[keys.length - 1] in parent && !isPlainObject(parent[keys[keys.length - 1]])) {
      add('R08', 'error', keys.join('/'), 'nhánh tùy chọn có mặt nhưng không phải object rules');
    }
  }

  // R09 — .indexOn bắt buộc.
  if (!indexHas(getAt(rulesRoot, ['online', 'profiles', '.indexOn']), 'nameKey')) {
    add('R09', 'error', 'online/profiles', '.indexOn phải gồm "nameKey"');
  }
  if (!indexHas(getAt(rulesRoot, ['online', 'leaderboards', '$type', '.indexOn']), 'best')) {
    add('R09', 'error', 'online/leaderboards/$type', '.indexOn phải gồm "best"');
  }

  return issues;
}

function runCli(argv) {
  const strict = argv.includes('--strict');
  const positional = argv.filter((a) => !a.startsWith('--'));
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const file = path.resolve(positional[0] || path.join(repoRoot, 'database.rules.json'));

  let raw;
  try {
    raw = fs.readFileSync(file);
  } catch (err) {
    console.log(`R01  ${file}  không đọc được file rules: ${err.message}`);
    return 1;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.toString('utf8'));
  } catch (err) {
    console.log(`R01  ${file}  JSON không hợp lệ: ${err.message}`);
    return 1;
  }

  const issues = checkRules(parsed);
  if (raw.length >= MAX_BYTES && !issues.some((i) => i.code === 'R01' && i.path === '')) {
    issues.unshift({ code: 'R01', level: 'error', path: '', message: `file rules quá lớn: ${raw.length} byte (giới hạn < ${MAX_BYTES})` });
  }

  for (const i of issues) {
    console.log(`${i.code}  ${i.path || '(gốc)'}  [${i.level}] ${i.message}`);
  }
  const errors = issues.filter((i) => i.level === 'error').length;
  const warns = issues.length - errors;
  console.log(`check-rules: ${path.relative(process.cwd(), file) || file} · ${errors} lỗi · ${warns} cảnh báo${strict ? ' · --strict' : ''}`);
  return errors > 0 || (strict && warns > 0) ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = runCli(process.argv.slice(2));
}
