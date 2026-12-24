import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LAMP_MODES,
  evaluatePasswordStrength,
  mapFirebaseAuthError,
  nextLampMode,
} from './authUi.ts';

test('nextLampMode cycles through all lamp atmospheres and wraps cleanly', () => {
  assert.equal(nextLampMode('off'), 'vintage');
  assert.equal(nextLampMode('vintage'), 'cyan');
  assert.equal(nextLampMode('cyan'), 'violet');
  assert.equal(nextLampMode('violet'), 'crimson');
  assert.equal(nextLampMode('crimson'), 'off');
  assert.equal(LAMP_MODES.length, 5);
});

test('evaluatePasswordStrength scores empty, short, fair, good, and strong passwords', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('').label, 'Empty');

  assert.equal(evaluatePasswordStrength('abc12').score, 1);
  assert.equal(evaluatePasswordStrength('abc12').label, 'Weak');

  assert.equal(evaluatePasswordStrength('abcdefgh').label, 'Fair');
  assert.equal(evaluatePasswordStrength('abcdef12').label, 'Good');
  assert.equal(evaluatePasswordStrength('FormaDesk!2026').score, 4);
  assert.equal(evaluatePasswordStrength('FormaDesk!2026').label, 'Strong');
});

test('mapFirebaseAuthError translates Firebase error codes into clear user messages', () => {
  assert.match(
    mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }),
    /Continue with Google/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' }),
    /closed/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/email-already-in-use' }),
    /already exists/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/missing-email' }),
    /enter your email/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/user-disabled' }),
    /disabled/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }),
    /Authorized domains/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/popup-blocked' }),
    /popup was blocked/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/some-other-code' }),
    /auth\/some-other-code/i
  );
  assert.match(mapFirebaseAuthError(new Error('boom')), /try again/i);
});
