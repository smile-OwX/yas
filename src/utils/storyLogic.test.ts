import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_YEAR,
  TARGET_YEAR,
  TOTAL_YEAR_CLICKS,
  STAGE_ORDER,
  getNextYearState,
  getYearProgress,
  getTensionLevel,
  getYearWish,
  getNextStage,
  getPrevStage,
  parseStageParam,
  getPaletteForState,
  getInitialSessionState,
  buildCombinedBehaviors,
  buildShareSummary,
} from './storyLogic';

test('year progression takes exactly 18 clicks from 2009 to burst into 2027', () => {
  let year = START_YEAR;
  let burstCount = 0;

  for (let click = 1; click <= TOTAL_YEAR_CLICKS; click++) {
    const step = getNextYearState(year);
    assert.equal(step.nextYear, year + 1);
    if (click < TOTAL_YEAR_CLICKS) {
      assert.equal(step.didBurst, false);
      assert.equal(step.isComplete, false);
    } else {
      assert.equal(step.nextYear, TARGET_YEAR);
      assert.equal(step.didBurst, true);
      assert.equal(step.isComplete, true);
      burstCount += 1;
    }
    year = step.nextYear;
  }

  assert.equal(burstCount, 1);
  assert.equal(getNextYearState(TARGET_YEAR).didBurst, false);
  assert.equal(getNextYearState(TARGET_YEAR).nextYear, TARGET_YEAR);
});

test('getYearProgress clamps values cleanly between 0 and 1', () => {
  assert.equal(getYearProgress(2005), 0);
  assert.equal(getYearProgress(START_YEAR), 0);
  assert.equal(getYearProgress(2018), 0.5);
  assert.equal(getYearProgress(TARGET_YEAR), 1);
  assert.equal(getYearProgress(2035), 1);
});

test('getTensionLevel escalates near 2027 and stops after burst', () => {
  assert.equal(getTensionLevel(2009), 'none');
  assert.equal(getTensionLevel(2019), 'none');
  assert.equal(getTensionLevel(2020), 'low');
  assert.equal(getTensionLevel(2023), 'low');
  assert.equal(getTensionLevel(2024), 'high');
  assert.equal(getTensionLevel(2026), 'high');
  assert.equal(getTensionLevel(2027), 'none');
});

test('every year from 2009 to 2027 has a unique non-empty French wish', () => {
  const seen = new Set<string>();
  for (let y = START_YEAR; y <= TARGET_YEAR; y++) {
    const wish = getYearWish(y);
    assert.ok(wish.length > 10, `Wish for ${y} is too short`);
    assert.equal(seen.has(wish), false, `Duplicate wish for ${y}`);
    seen.add(wish);
  }
  assert.match(getYearWish(2027), /2027/);
  assert.match(getYearWish(2027), /retard/i);
  assert.doesNotMatch(getYearWish(2027), /demain/i);
});

test('stage navigation steps forward and backward within bounds', () => {
  assert.equal(getPrevStage('years'), 'years');
  assert.equal(getNextStage('years'), 'merci');
  assert.equal(getNextStage('merci'), 'question');
  assert.equal(getNextStage('question'), 'renard');
  assert.equal(getNextStage('renard'), 'coeur');
  assert.equal(getNextStage('coeur'), 'coeur');
  assert.equal(getPrevStage('coeur'), 'renard');
});

test('parseStageParam accepts valid stage ids case-insensitively and rejects unknown', () => {
  assert.equal(parseStageParam('renard'), 'renard');
  assert.equal(parseStageParam(' COEUR '), 'coeur');
  assert.equal(parseStageParam('invalid'), null);
  assert.equal(parseStageParam(null), null);
});

test('getPaletteForState returns valid blue/red/green/orange colors for all stages', () => {
  for (const stage of STAGE_ORDER) {
    const palette = getPaletteForState(stage, stage === 'years' ? 2027 : 2009);
    assert.match(palette.bg, /^#[0-9A-Fa-f]{6}$/);
    assert.match(palette.accent, /^#[0-9A-Fa-f]{6}$/);
    assert.match(palette.orbD, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(palette.particleColors.includes('#2563EB')); // bleu
    assert.ok(palette.particleColors.includes('#DC2626')); // rouge
    assert.ok(palette.particleColors.includes('#16A34A')); // vert
    assert.ok(palette.particleColors.includes('#EA580C')); // orange
  }
});

test('getInitialSessionState locks to completed coeur screen when already played once', () => {
  assert.deepEqual(getInitialSessionState(true, null), {
    stage: 'coeur',
    year: TARGET_YEAR,
    isLockedComplete: true,
  });
  assert.deepEqual(getInitialSessionState(true, 'years'), {
    stage: 'coeur',
    year: TARGET_YEAR,
    isLockedComplete: true,
  });
  assert.deepEqual(getInitialSessionState(false, null), {
    stage: 'years',
    year: START_YEAR,
    isLockedComplete: false,
  });
  assert.deepEqual(getInitialSessionState(false, 'renard'), {
    stage: 'renard',
    year: TARGET_YEAR,
    isLockedComplete: false,
  });
});

test('buildCombinedBehaviors and buildShareSummary format feedback cleanly', () => {
  const combined = buildCombinedBehaviors({
    selectedSuggestions: ['Être trop têtu'],
    customNote: '  Répondre parfois en oubliant le contexte  ',
  });
  assert.deepEqual(combined, [
    'Être trop têtu',
    'Répondre parfois en oubliant le contexte',
  ]);

  const summary = buildShareSummary({
    selectedSuggestions: ['Être trop têtu'],
    customNote: 'Prendre un peu plus de temps',
  });
  assert.match(summary, /• Être trop têtu/);
  assert.match(summary, /• Prendre un peu plus de temps/);

  const emptySummary = buildShareSummary({
    selectedSuggestions: [],
    customNote: '   ',
  });
  assert.match(emptySummary, /ma fleur/i);
});
