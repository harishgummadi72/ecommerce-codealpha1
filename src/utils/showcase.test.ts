import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSlideNumber,
  getCircularOffset,
  normalizeSlideIndex,
  shouldSkipIntro,
} from './showcase';

test('normalizes negative and overflow slide indices cleanly', () => {
  assert.equal(normalizeSlideIndex(0, 5), 0);
  assert.equal(normalizeSlideIndex(5, 5), 0);
  assert.equal(normalizeSlideIndex(-1, 5), 4);
  assert.equal(normalizeSlideIndex(7, 5), 2);
});

test('computes shortest signed circular offset for 3D carousel arc', () => {
  assert.equal(getCircularOffset(0, 0, 5), 0);
  assert.equal(getCircularOffset(1, 0, 5), 1);
  assert.equal(getCircularOffset(2, 0, 5), 2);
  assert.equal(getCircularOffset(4, 0, 5), -1);
  assert.equal(getCircularOffset(3, 0, 5), -2);
  assert.equal(getCircularOffset(0, 4, 5), 1);
});

test('detects autostart query parameter and formats slide numbers', () => {
  assert.equal(shouldSkipIntro('?autostart=1'), true);
  assert.equal(shouldSkipIntro('?skipIntro=1'), true);
  assert.equal(shouldSkipIntro('?tab=audio'), false);
  assert.equal(shouldSkipIntro(''), false);
  assert.equal(formatSlideNumber(0), '01');
  assert.equal(formatSlideNumber(4), '05');
});
