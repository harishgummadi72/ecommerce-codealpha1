import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TILT_REST,
  computeTiltTarget,
  stepTiltState,
} from './magneticTilt.ts';

const CARD_RECT = { left: 100, top: 200, width: 300, height: 400 };

test('computeTiltTarget returns rest state when pointer is far away or rect is empty', () => {
  const far = computeTiltTarget(900, 900, CARD_RECT, { proximityPaddingPx: 60 });
  assert.deepEqual(far, DEFAULT_TILT_REST);

  const zero = computeTiltTarget(150, 250, { left: 0, top: 0, width: 0, height: 0 });
  assert.deepEqual(zero, DEFAULT_TILT_REST);
});

test('computeTiltTarget tilts toward corners with opposite image parallax and glare', () => {
  // Bottom-right corner inside the card
  const br = computeTiltTarget(400, 600, CARD_RECT, {
    maxRotateDeg: 10,
    maxParallaxPx: 12,
    hoverScale: 1.03,
  });
  assert.equal(br.influence, 1);
  assert.ok(br.rotateX < 0, 'bottom pointer should pitch top away (negative rotateX)');
  assert.ok(br.rotateY > 0, 'right pointer should tilt right edge (positive rotateY)');
  assert.ok(br.parallaxX < 0 && br.parallaxY < 0, 'inner image shifts opposite pointer');
  assert.equal(br.glareX, 100);
  assert.equal(br.glareY, 100);
  assert.ok(br.scale > 1.02);

  // Top-left corner inside the card
  const tl = computeTiltTarget(100, 200, CARD_RECT, { maxRotateDeg: 10 });
  assert.ok(tl.rotateX > 0);
  assert.ok(tl.rotateY < 0);
});

test('computeTiltTarget applies gentle proximity attraction before touching card edge', () => {
  // 36px outside the left edge with 72px proximity field => mid smoothstep influence
  const near = computeTiltTarget(64, 400, CARD_RECT, {
    maxRotateDeg: 10,
    proximityPaddingPx: 72,
  });
  assert.ok(near.influence > 0 && near.influence < 1);
  assert.ok(near.rotateY < 0, 'leans gently toward approaching left pointer');
  assert.ok(near.glareOpacity > 0 && near.glareOpacity < 0.24);
});

test('stepTiltState smoothly converges and settles cleanly back to rest', () => {
  let state = computeTiltTarget(380, 240, CARD_RECT);
  let settled = false;
  for (let i = 0; i < 80; i++) {
    const res = stepTiltState(state, DEFAULT_TILT_REST, 0.18);
    state = res.next;
    if (res.settled) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true);
  assert.deepEqual(state, DEFAULT_TILT_REST);
});
