import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COOKIE_CONSENT_VERSION,
  createCookieConsent,
  escapeHtmlServer,
  isSafeDeletionConfirmation,
  parseCookieConsent,
  validateRegistrationConsents,
} from './compliance.ts';
import {
  signUnsubscribeToken,
  verifyUnsubscribeToken,
} from '../lib/local-auth.ts';

test('cookie consent creation and parsing round-trip', () => {
  const accepted = createCookieConsent(true, '2026-12-24T00:00:00.000Z');
  assert.equal(accepted.version, COOKIE_CONSENT_VERSION);
  assert.equal(accepted.essential, true);
  assert.equal(accepted.preferences, true);

  const parsed = parseCookieConsent(JSON.stringify(accepted));
  assert.deepEqual(parsed, accepted);

  const rejected = createCookieConsent(false, '2026-12-24T00:00:00.000Z');
  const parsedRejected = parseCookieConsent(JSON.stringify(rejected));
  assert.equal(parsedRejected?.essential, true);
  assert.equal(parsedRejected?.preferences, false);
});

test('cookie consent parser rejects invalid or outdated payloads', () => {
  assert.equal(parseCookieConsent(null), null);
  assert.equal(parseCookieConsent('not-json'), null);
  assert.equal(
    parseCookieConsent(JSON.stringify({ version: 99, essential: true, preferences: true, decidedAt: '2026-01-01' })),
    null
  );
  assert.equal(
    parseCookieConsent(JSON.stringify({ version: COOKIE_CONSENT_VERSION, essential: false, preferences: true, decidedAt: '2026-01-01' })),
    null
  );
});

test('registration consents enforce both privacy/terms and age confirmation', () => {
  assert.equal(
    validateRegistrationConsents({ ageConfirmed: false, privacyAccepted: false }).ok,
    false
  );
  assert.equal(
    validateRegistrationConsents({ ageConfirmed: true, privacyAccepted: false }).ok,
    false
  );
  assert.equal(
    validateRegistrationConsents({ ageConfirmed: false, privacyAccepted: true }).ok,
    false
  );
  assert.equal(
    validateRegistrationConsents({ ageConfirmed: true, privacyAccepted: true }).ok,
    true
  );
});

test('deletion confirmation requires exact DELETE token', () => {
  assert.equal(isSafeDeletionConfirmation('delete'), false);
  assert.equal(isSafeDeletionConfirmation('YES'), false);
  assert.equal(isSafeDeletionConfirmation(' DELETE '), true);
  assert.equal(isSafeDeletionConfirmation('DELETE'), true);
});

test('unsubscribe HMAC token round-trips and rejects tampering', () => {
  const token = signUnsubscribeToken('Buyer@Example.com');
  assert.equal(verifyUnsubscribeToken(token), 'buyer@example.com');

  assert.equal(verifyUnsubscribeToken('invalid'), null);
  assert.equal(verifyUnsubscribeToken(`${token}x`), null);
  assert.equal(verifyUnsubscribeToken(token.replace('unsub.', 'local.')), null);
});

test('escapeHtmlServer escapes HTML metacharacters safely', () => {
  assert.equal(
    escapeHtmlServer(`<script>alert("x&'y")</script>`),
    '&lt;script&gt;alert(&quot;x&amp;&#39;y&quot;)&lt;/script&gt;'
  );
});
