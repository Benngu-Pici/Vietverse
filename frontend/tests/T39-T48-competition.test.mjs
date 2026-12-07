import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHOP_PRICES, TREASURE_REWARDS } from '../src/game/content/economy.js';
import { BADGES, earnedBadges } from '../src/game/content/badges.js';
import { dailyErrands, recordErrand } from '../src/game/content/dailyErrands.js';
import { unlockedNotes, readCultureNote } from '../src/game/content/cultureNotes.js';
import { DEMO_STORAGE_KEY, demoProgress, demoStep } from '../src/game/content/demoScript.js';
import { getDefaultNpcs } from '../src/game/content/npcRegistry.js';
import { getNpcAnchor } from '../src/game/content/npcAnchors.js';
import { makeHarborMusic, musicPattern } from '../src/game/audio/music.js';
import { TREASURES } from '../src/game/content/treasures.js';

test('T39 · simple expedition funds a lantern before the mist island', () => {
  const route = ['village-sand', 'village-pottery', 'east-shell'];
  const coins = route.reduce((sum, id) => sum + TREASURE_REWARDS[id].coins, 0);
  assert.ok(coins >= SHOP_PRICES['lotus-lantern']);
  assert.equal(Object.keys(TREASURE_REWARDS).length, 15);
});

test('T40 · all badge criteria derive from persistent milestones', () => {
  const progress = {
    treasuresFound: Object.fromEntries(TREASURES.map(({ id }) => [id, true])),
    fishingHauls: { one: { 'ca-chep': 1, 'ca-ro-dong': 1, 'ca-loc': 1, 'ca-tre': 1 } },
    bestRaceSec: 40, printed: { hanoi: true }, lighthouseLit: true,
    heritageSeals: { the1: true, the2: true, the3: true, the4: true }, placedSeals: { the7: true },
  };
  assert.deepEqual(earnedBadges({}), []);
  assert.deepEqual(earnedBadges(progress), BADGES);
  assert.deepEqual(earnedBadges(JSON.parse(JSON.stringify(progress))), BADGES);
});

test('T41 · day seeding, single payout and rejection of a day rollback', () => {
  const day = '2026-12-04';
  const p = { ...demoProgress(), hints: 3, placedSeals: { the7: true } };
  const errands = dailyErrands(day, p);
  assert.deepEqual(errands, dailyErrands(day, p));
  assert.notDeepEqual(errands, dailyErrands('2026-12-05', p));
  const done = errands.reduce((state, { id, target }) => recordErrand(state, day, id, id === 'race' ? target - 1 : target), p);
  assert.equal(done.hints, 4);
  assert.equal(recordErrand(done, day, 'fish', errands[0].target), done);
  assert.equal(recordErrand(done, '2026-12-03', 'race', 20), done);
});

test('T42 · only owned entries are readable and each three entries fund one hint', () => {
  const p = { ...demoProgress(), hints: 3 };
  assert.equal(readCultureNote(p, 'the7'), p);
  const notes = unlockedNotes(p);
  assert.ok(notes.every(({ url }) => url.startsWith('/explore?')));
  const done = notes.reduce((state, { id }) => readCultureNote(state, id), p);
  assert.equal(done.hints, 4);
  assert.equal(readCultureNote(done, notes[0].id), done);
});

test('T44 · five scenes vary motif and each night tempo slows', () => {
  const regions = ['lang', 'doi-truc', 'hai-dang', 'cho-noi', 'dao-suong-mu'];
  const patterns = regions.map((region) => musicPattern(region, 'day'));
  assert.equal(new Set(patterns.map((pattern) => JSON.stringify(pattern))).size, regions.length);
  regions.forEach((region, i) => {
    assert.deepEqual(musicPattern(region, 'day'), patterns[i]);
    assert.ok(musicPattern(region, 'night').tempo < patterns[i].tempo);
  });
});

test('T44 · switching regions crossfades and four closes disconnect every music node', () => {
  for (let cycle = 0; cycle < 4; cycle += 1) {
    const connected = new Set();
    const sources = [];
    function audioNode() {
      const node = {
        connect(target) { connected.add(node); return target; },
        disconnect() { connected.delete(node); },
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelAndHoldAtTime() {}, setTargetAtTime() {} },
      };
      return node;
    }
    const context = {
      currentTime: 12,
      createGain: audioNode,
      createBuffer: (_channels, frames) => ({ getChannelData: () => new Float32Array(frames) }),
      createBufferSource() {
        const node = audioNode();
        node.start = () => {};
        node.stop = (time) => { node.stopsAt = time; };
        sources.push(node);
        return node;
      },
    };
    const music = makeHarborMusic(context, {});
    music.select('lang', 'day', true);
    music.select('hai-dang', 'night', true);
    assert.equal(sources[0].stopsAt, 14.5);
    sources[0].onended();
    music.duck(true);
    music.close();
    assert.equal(connected.size, 0);
  }
});

test('T47 · storytellers occupy three free anchors and use UNESCO sources', () => {
  const original = getDefaultNpcs({ includeDebug: true });
  const npcs = getDefaultNpcs({ includeDebug: true, includeStories: true });
  const added = npcs.filter(({ source }) => Boolean(source));
  assert.equal(added.length, 3);
  assert.equal(new Set(npcs.map(({ anchorId }) => anchorId)).size, original.length + added.length);
  assert.ok(added.every(({ anchorId, source }) => getNpcAnchor(anchorId, 'v2') && new URL(source).hostname.endsWith('.unesco.org')));
});

test('T48 · demo progresses by real milestones and uses a separate save key', () => {
  let p = demoProgress();
  assert.equal(DEMO_STORAGE_KEY, 'vietverse.harbor.progress.v1:demo');
  assert.equal(demoStep(p).event, 'demo-dig');
  p.treasuresFound = { 'village-sand': true };
  assert.equal(demoStep(p).event, 'demo-drum');
  p.heritageSeals.the1 = true;
  assert.equal(demoStep(p).event, 'demo-seal');
  p.placedSeals.the1 = true;
  assert.equal(demoStep(p).travel, 'shrine');
  p.heritageSeals.the7 = true;
  assert.equal(demoStep(p).travel, 'plaza');
  p.placedSeals.the7 = true;
  assert.equal(demoStep(p).event, 'demo-festival');
  assert.equal(demoStep(demoProgress()).event, 'demo-dig');
});
