import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceOnboarding, getOnboardingStep } from '../src/game/content/onboarding.js';
import { nextGoal } from '../src/game/content/questGuide.js';

test('Onboarding follows bridge, conversation and treasure in order', () => {
  assert.equal(advanceOnboarding(0, 'npc'), 0);
  assert.equal(advanceOnboarding(0, 'bridge'), 1);
  assert.equal(advanceOnboarding(1, 'treasure'), 1);
  assert.equal(advanceOnboarding(1, 'npc'), 2);
  assert.equal(advanceOnboarding(2, 'treasure'), 3);
});

test('Existing progress stays out of onboarding and the stored skip survives reload', () => {
  assert.equal(getOnboardingStep({}), 0);
  assert.equal(getOnboardingStep({ treasuresFound: { 'village-sand': true } }), 3);
  assert.equal(getOnboardingStep({ onboardingStep: 1 }), 1);
  const saved = JSON.stringify({ onboardingStep: advanceOnboarding(0, 'skip'), onboardingDone: true });
  assert.equal(getOnboardingStep(JSON.parse(saved)), 3);
});

test('Journey always supplies a reachable next goal across the four chapters', () => {
  const four = { the1: true, the2: true, the3: true, the4: true };
  const cases = [
    [{}, 'drum'],
    [{ heritageSeals: { the1: true } }, 'place'],
    [{ heritageSeals: { the1: true }, placedSeals: { the1: true } }, 'stone'],
    [{ heritageSeals: { the1: true, the3: true }, placedSeals: { the1: true, the3: true } }, 'mask'],
    [{ placedSeals: four, heritageSeals: four }, 'lighthouse'],
    [{ placedSeals: four, lighthouseLit: true }, 'mist-shrine'],
    [{ placedSeals: four, lighthouseLit: true, heritageSeals: { ...four, the7: true } }, 'place-shrine'],
    [{ placedSeals: { ...four, the7: true }, lighthouseLit: true }, 'festival'],
  ];
  for (const [progress, expected] of cases) {
    const goal = nextGoal(progress);
    assert.equal(goal.id, expected);
    assert.ok(Number.isFinite(goal.x) && Number.isFinite(goal.z));
  }
});
