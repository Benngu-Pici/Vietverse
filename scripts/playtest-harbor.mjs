import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PerspectiveCamera, Vector3 } from '../frontend/node_modules/three/build/three.module.js';
import { CAMERA_ANGLE, SPAWN_V2, TELEPORT_SPOTS_V2, surface } from '../frontend/src/game/world/terrain.js';
import { STORY_SITES_V2 } from '../frontend/src/game/world/storySites.js';
import { DEMO_WAYPOINTS } from '../frontend/src/game/content/demoScript.js';

// Use an isolated guest context in a dedicated Chrome CDP session and a Vite preview.
// T27: cờ --online-perf (lọc khỏi tham số vị trí) chạy thêm bước đo 5 vùng ± 7 bot, rò bộ nhớ và ?offline.
const cliArgs = process.argv.slice(2);
const onlinePerf = cliArgs.includes('--online-perf');
const demo = cliArgs.includes('--demo');
const screenshots = cliArgs.includes('--screenshots');
const [base = 'http://127.0.0.1:5195', port = '9338', dayScreenshot, festivalScreenshot] = cliArgs.filter((arg) => !arg.startsWith('--'));
const cdp = `http://127.0.0.1:${port}`;
const { webSocketDebuggerUrl } = await (await fetch(`${cdp}/json/version`)).json();
const socket = new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const progressKey = 'vietverse.harbor.progress.v1';
const overlay = '[data-debug-overlay]';
const heading = '.harbor-heading span';
const plaza = { x: 0, z: 0.75 };
const shrine = { x: -44.8, z: 4 };
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const query = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
const errors = [];
const downloads = new Map();
const pending = new Map();
let sequence = 0;
let sessionId;
let browserContextId;
let downloadDir;
let downloadPath;
// T27 · bước ?offline: ghi lại mọi URL/frame mạng và exception trong lúc theo dõi.
const netWatch = { active: false, hits: [], exceptions: [] };
const touchesOnline = (text) => typeof text === 'string' && (text.includes('"online/') || text.includes('/online/'));

socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    pending.get(message.id)?.(message);
    pending.delete(message.id);
    return;
  }
  const { method, params } = message;
  if (netWatch.active) {
    if (method === 'Network.requestWillBeSent') {
      const { url, postData } = params.request || {};
      if (touchesOnline(url) || touchesOnline(postData)) netWatch.hits.push(`request ${url}`);
    } else if (method === 'Network.webSocketCreated') {
      if (touchesOnline(params.url)) netWatch.hits.push(`websocket ${params.url}`);
    } else if (method === 'Network.webSocketFrameSent') {
      const payload = params.response?.payloadData;
      if (touchesOnline(payload)) netWatch.hits.push(`frame ${String(payload).slice(0, 160)}`);
    } else if (method === 'Runtime.exceptionThrown') {
      netWatch.exceptions.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    }
  }
  if (method === 'Browser.downloadWillBegin') {
    downloads.set(params.guid, params);
  } else if (method === 'Browser.downloadProgress') {
    downloads.set(params.guid, { ...downloads.get(params.guid), ...params });
  } else if (method === 'Runtime.exceptionThrown') {
    errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
  } else {
    const error = method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(params.type)
      ? params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')
      : method === 'Log.entryAdded' && ['warning', 'error'].includes(params.entry.level)
        ? params.entry.text
        : '';
    if (/WebGL|THREE\.|shader|VALIDATE_STATUS|AudioContext|Web Audio/i.test(error)
      && !/^THREE\.WebGLRenderer: Context Lost\.?$/i.test(error)) {
      errors.push(error);
    }
  }
});

async function send(method, params = {}, inTab = true) {
  const id = ++sequence;
  const response = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timed out: ${method}`));
    }, 30_000);
    pending.set(id, (message) => {
      clearTimeout(timeout);
      resolve(message);
    });
    socket.send(JSON.stringify({ id, method, params, ...(inTab ? { sessionId } : {}) }));
  });
  if (response.error) throw Error(`${method}: ${response.error.message}`);
  return response.result;
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) {
    throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result.value;
}

async function until(expression) {
  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    try {
      if (await evaluate(`Boolean(${expression})`)) return;
    } catch (error) {
      if (!/execution context|Cannot find context|Inspected target navigated/i.test(error.message)) throw error;
    }
    await pause(160);
  }
  throw Error(`Timed out: ${expression}\n${await evaluate('document.body?.innerText.slice(0, 650)')}`);
}

async function navigate(path) {
  const url = new URL(path, base).href;
  const [current, previousDocument] = await evaluate('[location.href, window.playtestDocumentId]');
  if (current === url) await send('Page.reload');
  else await send('Page.navigate', { url });
  await until(`location.href === ${JSON.stringify(url)} && window.playtestDocumentId
    && window.playtestDocumentId !== ${JSON.stringify(previousDocument)}`);
}

async function start(search = '') {
  await navigate(`/game3d${search}`);
  await until(`${query(heading)} && window.liveGL?.() === 1`);
  if (search) await until(`Number(${query(overlay)}?.dataset.calls) > 0`);
}

async function click(selector) {
  await until(query(selector));
  await evaluate(`${query(selector)}.click()`);
}

async function pointerClick(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, x, y });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, x, y });
}

async function clickControl(selector) {
  await until(query(selector));
  const [x, y] = await evaluate(`(() => {
    const element = ${query(selector)};
    element.scrollIntoView({block:'nearest'});
    const rect = element.getBoundingClientRect();
    return [rect.left + rect.width / 2, rect.top + rect.height / 2];
  })()`);
  await pointerClick(x, y);
}

async function clickBagControl(selector) {
  await clickControl('.harbor-bag-trigger');
  await clickControl(selector);
  const close = 'dialog[open][aria-labelledby="harbor-bag-title"] header button';
  if (await evaluate(`Boolean(${query(close)})`)) await clickControl(close);
}

async function key(type, code, value = code.slice(-1).toLowerCase()) {
  await send('Input.dispatchKeyEvent', { type, code, key: value });
}

async function tap(code, value) {
  await key('keyDown', code, value);
  await key('keyUp', code, value);
}

async function closeWithEscape() {
  await tap('Escape', 'Escape');
  await until("!document.querySelector('dialog[open], .vv-modal-backdrop')");
}

async function stats() {
  const values = await evaluate(`Object.fromEntries(
    ['calls','fps','avgFps','triangles','x','y','z'].map(key => [key, Number(${query(overlay)}.dataset[key])])
  )`);
  assert.ok(values.fps > 0 && values.calls > 0 && values.triangles > 0, JSON.stringify(values));
  return values;
}

async function at({ x, z }, tolerance = 0.85) {
  await until(`Math.hypot(Number(${query(overlay)}?.dataset.x) - (${x}), Number(${query(overlay)}?.dataset.z) - (${z})) < ${tolerance}`);
}

async function teleport(id) {
  await click(`[data-tp="${id}"]`);
  await at(TELEPORT_SPOTS_V2.find((spot) => spot.id === id), 0.15);
}

async function clickGround(from, to) {
  const [left, top, width, height] = await evaluate(`(() => {
    const {left,top,width,height} = document.querySelector('.harbor-game canvas').getBoundingClientRect();
    return [left,top,width,height];
  })()`);
  const pitch = 49 * Math.PI / 180;
  const focus = new Vector3(from.x, (from.y ?? surface(from.x, from.z)) + 0.78, from.z);
  const camera = new PerspectiveCamera(32, width / height, 0.15, 120);
  camera.position.copy(focus).addScaledVector(new Vector3(
    Math.sin(CAMERA_ANGLE) * Math.cos(pitch), Math.sin(pitch), Math.cos(CAMERA_ANGLE) * Math.cos(pitch),
  ), width < height ? 18.5 : 20.5);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  const point = new Vector3(to.x, to.y ?? surface(to.x, to.z), to.z).project(camera);
  assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, 'Ground target must be on screen');
  await pointerClick(left + (point.x + 1) * width / 2, top + (1 - point.y) * height / 2);
}

async function verifyRubbings() {
  for (const [index, id] of ['doi-truc', 'hai-dang', 'cho-noi'].entries()) {
    const spot = TELEPORT_SPOTS_V2.find((entry) => entry.id === id);
    const site = STORY_SITES_V2[index];
    const near = { x: site.x, z: site.z + (index === 0 ? 1.1 : -1.1) };
    await teleport(id);
    await clickGround(spot, near);
    await until(`JSON.parse(localStorage.getItem(${JSON.stringify(progressKey)}))?.rubbings?.${site.id}`);
  }
  await clickBagControl('.harbor-mood-btn');
  await until("!document.querySelector('.harbor-ink')");
}

async function verifySkiff() {
  const market = TELEPORT_SPOTS_V2.find(({ id }) => id === 'cho-noi');
  await teleport(market.id);
  await clickGround(market, { x: 5.6, z: 32.45 });
  await until("document.querySelector('.harbor-skiff button')?.textContent.includes('Lên thuyền')");
  await tap('KeyE');
  await until(`${query(heading)}.textContent.startsWith('Trên thuyền')`);
  await until("document.querySelector('.harbor-interact')?.textContent.includes('Thả phao câu cá')");
  await tap('KeyF');
  await until("document.querySelector('.harbor-fishing-track')");
  await click('.harbor-fishing-hud button:last-child');
  await until("!document.querySelector('.harbor-fishing-track')");
  await pause(800);
  const dock = { x: 12.4, z: 33.2, y: 0 };
  await clickGround(await stats(), dock);
  await at(dock, 0.6);
  await until("document.querySelector('.harbor-race-panel')?.textContent.includes('Dừng đua')");
  await click('.harbor-race-panel button');
  await until("document.querySelector('.harbor-skiff button')?.textContent.includes('Lên bờ')");
  await tap('KeyE');
  await until(`!${query(heading)}.textContent.startsWith('Trên thuyền')`);
}

async function measure(label) {
  const samples = [];
  for (const spot of TELEPORT_SPOTS_V2) {
    await teleport(spot.id);
    let peak = 0;
    let sample;
    for (let i = 0; i < 4; i++) {
      await pause(450);
      sample = await stats();
      peak = Math.max(peak, sample.calls);
    }
    assert.ok(peak < 90, `${label} · ${spot.id} · ${peak}/90 draw calls`);
    samples.push({ region: spot.id, ...sample, peakCalls: peak });
  }
  console.log(label);
  console.table(samples);
}

async function stageFixture(lighthouseLit, placed) {
  const earned = Object.fromEntries(['the1', 'the2', 'the3', 'the4', 'the5', 'the6'].map((id) => [id, true]));
  const fixture = {
    lighthouseLit,
    heritageSeals: earned,
    placedSeals: Object.fromEntries(Object.keys(earned).slice(0, placed).map((id) => [id, true])),
    treasuresFound: { 'village-sand': true },
    bestRaceSec: 19.25,
    fishingHauls: { test: { 'ca-bong-tuong': 1 } },
  };
  await evaluate(`localStorage.setItem(${JSON.stringify(progressKey)}, ${JSON.stringify(JSON.stringify(fixture))})`);
  await start('?debug&tp=lang');
}

async function pngDownload() {
  const modal = 'dialog[aria-labelledby="passport-title"]';
  await clickBagControl('.harbor-passport-trigger');
  await until(`${query(modal + ' canvas')}?.width === 1080 && ${query(modal + ' canvas')}?.height === 1350`);
  assert.deepEqual(await evaluate(`Array.from(${query(modal)}.querySelectorAll('nav a'), a => a.getAttribute('href'))`), ['/explore', '/ar', '/profile']);
  assert.deepEqual(await evaluate(`Array.from(${query(modal)}.querySelectorAll('dd'), dd => dd.textContent)`),
    ['1/15', '7/7', '1/8', '19.25 giây']);
  await clickControl(`${modal} .vv-btn-primary:not(:disabled)`);
  const deadline = Date.now() + 15_000;
  let complete;
  while (!complete && Date.now() < deadline) {
    complete = Array.from(downloads.values()).find((entry) => entry.state === 'completed');
    if (!complete) await pause(150);
  }
  assert.ok(complete, 'Passport download completed');
  downloadPath = complete.filePath ?? join(downloadDir, complete.guid);
  assert.equal(complete.suggestedFilename, 'vietverse-ho-chieu-nha-tham-hiem.png');
  let png;
  const fileDeadline = Date.now() + 5000;
  while (!png) {
    try {
      png = await readFile(downloadPath);
    } catch (error) {
      if (error.code !== 'ENOENT' || Date.now() >= fileDeadline) throw error;
      await pause(150);
    }
  }
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1350);
  await closeWithEscape();
}

async function screenshot(path) {
  if (!path) return;
  const options = path.endsWith('.jpg') ? { format: 'jpeg', quality: 90 } : { format: 'png' };
  await writeFile(path, Buffer.from((await send('Page.captureScreenshot', options)).data, 'base64'));
}

async function verifyDemo() {
  const demoKey = JSON.stringify(`${progressKey}:demo`);
  const ordinary = await evaluate(`localStorage.getItem(${JSON.stringify(progressKey)})`);
  const save = (check) => `JSON.parse(localStorage.getItem(${demoKey}))?.${check}`;
  const begin = Date.now();
  await start('?demo&debug');
  await until("document.querySelector('[data-goal-pin=\"demo-dig\"]')");
  await tap('KeyF');
  await until(save("treasuresFound?.['village-sand']"));
  await click('.harbor-coach button:first-of-type');
  await at(DEMO_WAYPOINTS.plaza, 0.35);
  await until("document.body.innerText.includes('Nghe nhịp Trống Đồng')");
  await tap('KeyF');
  await until("document.body.innerText.includes('Gõ trống ·')");
  await tap('KeyF');
  await pause(460);
  await tap('KeyF');
  await pause(920);
  await tap('KeyF');
  await until(save('heritageSeals?.the1'));
  await tap('KeyE');
  await click('[data-seal="the1"] button');
  await closeWithEscape();
  await until('document.querySelector(".harbor-game").dataset.mistUnlocked === "true"');

  await click('.harbor-coach button:first-of-type');
  await at(DEMO_WAYPOINTS.shrine, 0.15);
  await tap('KeyE');
  await until(save('heritageSeals?.the7'));

  await click('.harbor-coach button:first-of-type');
  await at(DEMO_WAYPOINTS.plaza, 0.15);
  await tap('KeyE');
  await click('[data-seal="the7"] button');
  await closeWithEscape();
  await until('document.querySelector(".harbor-game").dataset.festivalActive === "true"');
  const seconds = Math.round((Date.now() - begin) / 1000);
  assert.ok(seconds < 360, 'Demo walkthrough must take under six minutes');
  assert.ok((await stats()).calls < 90);
  assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(progressKey)})`), ordinary);
  await click('.harbor-coach button:last-child');
  await until('document.querySelector(".harbor-game").dataset.festivalActive === "false"');
  assert.ok(await evaluate(`!${save('treasuresFound')}?.['village-sand']`));
  console.log(`T48 · Demo completed in ${seconds}s via real input, regular save preserved and demo reset verified.`);
}

async function captureCompetition() {
  const folder = 'docs/submission';
  await mkdir(folder, { recursive: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const original = await evaluate(`localStorage.getItem(${JSON.stringify(progressKey)})`);
  const seed = (festival) => evaluate(`localStorage.setItem(${JSON.stringify(progressKey)}, ${JSON.stringify(JSON.stringify({
    onboardingDone: true,
    lighthouseLit: true,
    heritageSeals: { the1: true, the2: true, the3: true, the4: true, ...(festival ? { the7: true } : {}) },
    placedSeals: { the1: true, the2: true, the3: true, the4: true, ...(festival ? { the7: true } : {}) },
  }))})`);
  const rows = [];
  let number = 1;
  try {
    for (const stage of ['day', 'night', 'festival']) {
      await seed(stage === 'festival');
      for (const { id } of TELEPORT_SPOTS_V2) {
        await start(`?offline&debug&tp=${id}&quality=high`);
        if (stage !== 'day') {
          await tap('KeyN');
          await tap('KeyN');
          await until("document.querySelector('.harbor-ink')");
        }
        await pause(1200);
        const sample = await stats();
        rows.push({ stage, id, ...sample });
        assert.ok(sample.calls < 90, `${stage} ${id}: ${sample.calls} draw calls`);
        if (stage === 'day' || (stage === 'night' && id !== 'dao-suong-mu') || (stage === 'festival' && id === 'lang')) {
          await evaluate("document.querySelector('[data-debug-overlay]').style.visibility = 'hidden'");
          await screenshot(`${folder}/${String(number++).padStart(2, '0')}-${id}-${stage}.jpg`);
        }
      }
    }
    console.table(rows);
  } finally {
    await evaluate(original === null ? `localStorage.removeItem(${JSON.stringify(progressKey)})`
      : `localStorage.setItem(${JSON.stringify(progressKey)}, ${JSON.stringify(original)})`);
  }
}

// ---------- T27 · --online-perf ----------
const ONLINE_PERF_REGIONS = ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu'];

/** Mở `/game3d<search>`, chờ ổn định 3 s rồi lấy đỉnh draw calls qua 4 mẫu. */
async function settledStats(search) {
  await start(search);
  await pause(3000);
  let peak = 0;
  let sample;
  for (let i = 0; i < 4; i++) {
    sample = await stats();
    peak = Math.max(peak, sample.calls);
    await pause(400);
  }
  return { search, calls: peak, triangles: sample.triangles, fps: sample.fps, avgFps: sample.avgFps };
}

async function verifyOnlinePerf() {
  const rows = [];
  for (const tp of ONLINE_PERF_REGIONS) {
    const solo = await settledStats(`?debug&tp=${tp}`);
    const bots = await settledStats(`?debug&tp=${tp}&bots=7`);
    rows.push({ tp, solo, bots });
  }
  const race = await settledStats('?debug&tp=cho-noi&bots=7&mprace');

  console.log('\n### T27 · Hiệu năng 8 người (7 bot + 1)\n');
  console.log('| Vùng | Calls 0 bot | Calls 7 bot | Chênh | Tam giác 0 / 7 bot | FPS 0 / 7 bot |');
  console.log('|---|---|---|---|---|---|');
  for (const { tp, solo, bots } of rows) {
    console.log(`| ${tp} | ${solo.calls} | ${bots.calls} | ${bots.calls - solo.calls} | ${solo.triangles} / ${bots.triangles} | ${solo.fps} / ${bots.fps} |`);
  }
  console.log(`| cho-noi · bots=7 · mprace | — | ${race.calls} | — | ${race.triangles} | ${race.fps} |\n`);

  for (const { tp, solo, bots } of rows) {
    assert.ok(solo.calls < 90, `Online perf · ${tp} · 0 bot · ${solo.calls}/90 draw calls`);
    assert.ok(bots.calls < 90, `Online perf · ${tp} · 7 bot · ${bots.calls}/90 draw calls`);
    assert.ok(bots.calls - solo.calls <= 3, `Online perf · ${tp} · chênh có/không bot ${bots.calls - solo.calls} > 3`);
  }
  assert.ok(race.calls < 90, `Online perf · cho-noi&bots=7&mprace · ${race.calls}/90 draw calls`);
}

/** Vào/ra `/game3d?debug&bots=7` 3 lần; số GL buffer sống (≈ geometry) lần 3 ≤ lần 1 + 8 (~2 geometry × 4 thuộc tính). */
async function verifyOnlineMemory() {
  const counts = [];
  await start('?debug&bots=7');
  for (let cycle = 0; cycle < 3; cycle++) {
    if (cycle > 0) {
      // Điều hướng SPA (không tải lại tài liệu) để rò rỉ JS/GPU giữa các lần vào còn nhìn thấy được.
      await clickBagControl('.harbor-home[href="/"]');
      await until("!document.querySelector('.harbor-game') && liveGL() === 0");
      await evaluate('history.back()');
      await until(`${query(heading)} && liveGL() === 1 && Number(${query(overlay)}?.dataset.calls) > 0`);
    }
    await pause(3000);
    counts.push({ cycle: cycle + 1, liveBuffers: await evaluate('liveBuffers()'), calls: (await stats()).calls });
  }
  console.log('T27 · Rò bộ nhớ (GL buffer sống / geometry) sau 3 vòng ra/vào ?debug&bots=7');
  console.table(counts);
  assert.ok(counts[2].liveBuffers <= counts[0].liveBuffers + 8,
    `GL buffer lần 3 (${counts[2].liveBuffers}) > lần 1 (${counts[0].liveBuffers}) + 8 — nghi rò geometry`);
}

/** `/game3d?offline`: không frame/request nào chạm `online/`, không exception; luồng solo chính vẫn chạy. */
async function verifyOfflineSolo() {
  await send('Network.enable');
  netWatch.active = true;
  netWatch.hits.length = 0;
  netWatch.exceptions.length = 0;
  try {
    await navigate('/game3d?offline');
    await until(`${query(heading)} && window.liveGL?.() === 1`);
    assert.equal(await evaluate(`${query(heading)}.textContent`), 'Làng Bến');
    await start('?offline&debug');
    await at(SPAWN_V2, 0.15);
    await clickGround(SPAWN_V2, plaza);
    await at(plaza);
    await until("document.querySelector('.harbor-interact')?.textContent.includes('Hốc Mảnh Ấn')");
    const waypoint = { x: -5, z: -2.6 };
    await clickGround(plaza, waypoint);
    await at(waypoint, 1.1);
    const press = { x: -8.9, z: -4.6 };
    await clickGround(await stats(), press);
    await until("document.querySelector('.harbor-interact')?.textContent.includes('Bàn Triện')");
    await tap('KeyE');
    await until("document.getElementById('harbor-seal-title')?.textContent.includes('Bàn Triện')");
    await closeWithEscape();
    await pause(1500);
  } finally {
    netWatch.active = false;
    await send('Network.disable').catch(() => {});
  }
  console.log(`T27 · ?offline: ${netWatch.hits.length} frame/request tới online/, ${netWatch.exceptions.length} exception`);
  assert.deepEqual(netWatch.hits, [], '?offline không được gửi frame/request nào tới online/');
  assert.deepEqual(netWatch.exceptions, [], '?offline không được có Runtime.exceptionThrown');
}

try {
  ({ browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true }, false));
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }, false);
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }, false));
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  downloadDir = await mkdtemp(join(tmpdir(), 'vietverse-passport-'));
  await send('Browser.setDownloadBehavior', {
    behavior: 'allowAndName', browserContextId, downloadPath: downloadDir, eventsEnabled: true,
  }, false);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.playtestDocumentId = Math.random().toString(36);
    const contexts = new Set(), original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(...args) {
      const context = original.apply(this,args);
      if (context && args[0] === 'webgl2' && !contexts.has(context)) {
        contexts.add(context);
        context.__liveBuffers = 0;
        const create = context.createBuffer, remove = context.deleteBuffer;
        context.createBuffer = function(...a) { const b = create.apply(this, a); if (b) this.__liveBuffers++; return b; };
        context.deleteBuffer = function(b) { if (b) this.__liveBuffers--; return remove.call(this, b); };
      }
      return context;
    };
    window.liveGL = () => [...contexts].filter(gl => !gl.isContextLost()).length;
    window.liveBuffers = () => [...contexts].filter(gl => !gl.isContextLost()).reduce((sum, gl) => sum + gl.__liveBuffers, 0);
    const sessions = [], Audio = window.AudioContext || window.webkitAudioContext;
    window.AudioContext = class extends Audio { constructor(...args) { super(...args); sessions.push(this); } };
    window.activeAudio = () => sessions.filter(context => context.state !== 'closed').length;
    window.runningAudio = () => sessions.some(context => context.state === 'running');
  ` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  if (demo || screenshots) {
    await start('?offline&debug');
    if (demo) await verifyDemo();
    if (screenshots) await captureCompetition();
    assert.deepEqual(errors, []);
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  }
  if ((!demo && !screenshots) || onlinePerf) {
  await start();
  assert.equal(await evaluate(`${query(heading)}.textContent`), 'Làng Bến');
  assert.equal(await evaluate(`Boolean(${query(overlay)})`), false);
  assert.equal(await evaluate("document.querySelector('.harbor-game').dataset.mistUnlocked"), 'false');
  for (const name of ['traveler', 'vietverse']) {
    await until(`performance.getEntriesByType('resource').some(entry => new URL(entry.name).pathname === '/game/models/${name}.glb' && entry.decodedBodySize > 0)`);
  }
  await click('.harbor-emotes button');
  await until("document.querySelectorAll('.harbor-bubble').length === 2");
  await clickBagControl('.harbor-map-trigger');
  await until("document.querySelector('.harbor-treasure-dialog[open]')");
  await closeWithEscape();
  await clickBagControl('.harbor-journal-trigger');
  await until("document.body.innerText.includes('Cá bống tượng')");
  await closeWithEscape();
  await clickBagControl('.harbor-sound');
  await until('runningAudio()');
  await tap('KeyN');
  await tap('KeyN');
  await until("document.querySelector('.harbor-ink strong')?.textContent === 'Đèn Lồng Ký Ức'");

  for (let cycle = 0; cycle < 4; cycle++) {
    await clickBagControl('.harbor-home[href="/"]');
    await until("!document.querySelector('.harbor-game') && liveGL() === 0 && activeAudio() === 0");
    await evaluate('history.back()');
    await until(`${query(heading)}?.textContent === 'Làng Bến' && liveGL() === 1`);
    await clickBagControl('.harbor-mood-btn');
    await until('runningAudio()');
  }
  await clickBagControl('.harbor-sound');
  await until('activeAudio() === 0');
  console.log('Route, assets, emotes, journal, night lighting and four WebGL/Audio exit cycles verified.');

  await start('?debug');
  await at(SPAWN_V2, 0.15);
  for (const spot of TELEPORT_SPOTS_V2) {
    await start(`?debug&tp=${spot.id}`);
    await at(spot, 0.15);
    const { calls } = await stats();
    assert.ok(calls < 90, `Direct debug link · ${spot.id} · ${calls}/90 draw calls`);
  }
  console.log('Direct debug links verified for all five regions.');

  await start('?debug&tp=lang');
  await screenshot(dayScreenshot);
  await measure('Locked state · day');
  await clickBagControl('.harbor-mood-btn');
  await clickBagControl('.harbor-mood-btn');
  await until("document.querySelector('.harbor-ink')");
  await measure('Locked state · night');
  await verifyRubbings();
  await teleport('lang');
  await tap('KeyF');
  await until(`JSON.parse(localStorage.getItem(${JSON.stringify(progressKey)}))?.treasuresFound?.['village-sand']`);
  await verifySkiff();
  console.log('Three night rubbings, treasure dig, boarding, casting, rowing and docking verified.');

  await stageFixture(false, 4);
  assert.equal(await evaluate("document.querySelector('.harbor-game').dataset.mistUnlocked"), 'false', 'Four placed seals still need the lighthouse');
  await stageFixture(true, 3);
  assert.equal(await evaluate("document.querySelector('.harbor-game').dataset.mistUnlocked"), 'false', 'Lighthouse still needs the fourth placed seal');

  await clickGround(SPAWN_V2, plaza);
  await at(plaza);
  await until("document.querySelector('.harbor-interact')?.textContent.includes('Hốc Mảnh Ấn')");
  await tap('KeyE');
  await until("document.querySelector('.vv-heritage-status')?.textContent.includes('3/4 Mảnh Ấn')");
  await click('[data-seal="the4"] button');
  await until("document.querySelector('.harbor-game').dataset.mistUnlocked === 'true'");
  assert.equal(await evaluate(`document.querySelectorAll(${JSON.stringify('.vv-heritage-list [data-placed="true"]')}).length`), 4);
  await closeWithEscape();

  await teleport('dao-suong-mu');
  await clickGround(TELEPORT_SPOTS_V2.find(({ id }) => id === 'dao-suong-mu'), shrine);
  await at(shrine);
  await until("document.querySelector('.harbor-interact')?.textContent.includes('Thỉnh Mảnh Ấn Hội An')");
  await tap('KeyE');
  await until(`JSON.parse(localStorage.getItem(${JSON.stringify(progressKey)}))?.heritageSeals?.the7`);
  assert.equal(await evaluate("document.querySelector('.harbor-game').dataset.festivalActive"), 'false', 'Finding the seal does not start the festival');

  await teleport('lang');
  await clickGround(SPAWN_V2, plaza);
  await at(plaza);
  await tap('KeyE');
  await click('[data-seal="the7"] button');
  await until("document.querySelector('.harbor-game').dataset.festivalActive === 'true' && document.querySelector('.harbor-ink')");
  await pause(1200);
  assert.ok((await stats()).calls < 90, 'Festival burst at the plaza stays below 90 draw calls');
  await screenshot(festivalScreenshot);
  await measure('Festival active · night');
  await pngDownload();

  await start('?debug&tp=lang');
  assert.equal(await evaluate("document.querySelector('.harbor-game').dataset.festivalActive"), 'true');
  await clickBagControl('.harbor-atlas-trigger');
  await click('.vv-tabs button:nth-child(2)');
  assert.equal(await evaluate("document.querySelectorAll('.vv-heritage-list li').length"), 7);
  assert.equal(await evaluate(`${query('[data-seal="the7"]')}.dataset.placed`), 'true');
  await closeWithEscape();

  await key('keyDown', 'KeyD');
  await until(`Number(${query(overlay)}.dataset.x) > 0.9`);
  await key('keyUp', 'KeyD');
  await teleport('lang');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  const stick = await evaluate(`(() => {
    const rect = document.querySelector('.harbor-stick').getBoundingClientRect();
    return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
  })()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [stick] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x + 20, y: stick.y + 20 }] });
  await until(`Math.hypot(Number(${query(overlay)}.dataset.x), Number(${query(overlay)}.dataset.z) - 3.5) > 0.8`);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await evaluate("document.querySelector('.harbor-stick span').style.transform"), 'none');
  await clickBagControl('.harbor-passport-trigger');
  await until("document.querySelector('.vv-passport-dialog[open]')");
  assert.ok(await evaluate("document.querySelector('.vv-passport-dialog').getBoundingClientRect().width <= innerWidth"));
  await closeWithEscape();
  console.log('Seal persistence, festival, 1080 × 1350 PNG, keyboard and mobile controls verified.');

  await navigate('/minigame');
  await until("document.querySelector('.exp-action') && liveGL() === 1");
  assert.deepEqual(errors, []);
  console.log('Legacy Three.js adventure rendered. No WebGL/Audio errors or uncaught exceptions.');

  if (onlinePerf) {
    await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await verifyOnlinePerf();
    await verifyOnlineMemory();
    await verifyOfflineSolo();
    assert.deepEqual(errors, []);
    console.log('T27 · --online-perf: 5 vùng ± 7 bot, mprace, rò bộ nhớ và ?offline đều đạt.');
  }
  }
} finally {
  try {
    if (browserContextId) await send('Target.disposeBrowserContext', { browserContextId }, false);
  } finally {
    socket.close();
    if (downloadDir) {
      if (downloadPath) await unlink(downloadPath).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      });
      await rmdir(downloadDir).catch(() => {});
    }
  }
}
