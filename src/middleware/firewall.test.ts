import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingWindowLimiter,
  hasBlockedPathOrProbe,
  hasSuspiciousPayloadKey,
  hasSuspiciousQueryPattern,
  isAllowedMethod,
  isTrustedOrigin,
} from './firewall.ts';

test('isAllowedMethod permits standard REST verbs and blocks TRACE/TRACK/CONNECT', () => {
  for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    assert.equal(isAllowedMethod(method), true);
  }
  assert.equal(isAllowedMethod('TRACE'), false);
  assert.equal(isAllowedMethod('TRACK'), false);
  assert.equal(isAllowedMethod('CONNECT'), false);
});

test('hasBlockedPathOrProbe blocks traversal, secret files, scanner probes, and null bytes', () => {
  assert.equal(hasBlockedPathOrProbe('/.env').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/.git/config').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/wp-admin/install.php').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/../../etc/passwd').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/%2e%2e%2fsecret').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/api/products?q=test%00').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/server.ts').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/backup.sql').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/firebase-applet-config.json').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/firebase-applet-config.json?import', { isProd: true }).blocked, true);
  assert.equal(hasBlockedPathOrProbe('/firebase-applet-config.json', { isProd: false }).blocked, true);
  assert.equal(hasBlockedPathOrProbe('/firebase-applet-config.json?import', { isProd: false }).blocked, false);
  assert.equal(hasBlockedPathOrProbe('/src/db/queries.ts').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/src/middleware/auth.ts').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/src/lib/firebase-admin.ts').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/src/lib/local-auth.ts').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/src/lib/email.ts').blocked, true);
  assert.equal(hasBlockedPathOrProbe('/src/App.tsx', { isProd: true }).blocked, true);
  assert.equal(hasBlockedPathOrProbe('/' + 'a'.repeat(2100)).blocked, true);

  assert.equal(hasBlockedPathOrProbe('/').blocked, false);
  assert.equal(hasBlockedPathOrProbe('/src/lib/firebase.ts', { isProd: false }).blocked, false);
  assert.equal(hasBlockedPathOrProbe('/api/products?category=Audio&q=walnut').blocked, false);
  assert.equal(hasBlockedPathOrProbe('/api/orders/12/address').blocked, false);
  assert.equal(hasBlockedPathOrProbe('/assets/hero_forma_studio.jpg').blocked, false);
});

test('hasSuspiciousQueryPattern catches XSS/SQLi while allowing normal search queries', () => {
  assert.equal(hasSuspiciousQueryPattern('q=%3Cscript%3Ealert(1)%3C/script%3E'), true);
  assert.equal(hasSuspiciousQueryPattern('q=union%20select%20password%20from%20users'), true);
  assert.equal(hasSuspiciousQueryPattern('q=foo;drop%20table%20orders'), true);
  assert.equal(hasSuspiciousQueryPattern('q=javascript:alert(1)'), true);
  assert.equal(hasSuspiciousQueryPattern('q=test--'), true);

  assert.equal(hasSuspiciousQueryPattern('category=Audio&q=walnut%20turntable'), false);
  assert.equal(hasSuspiciousQueryPattern('q=Sony+WH-1000XM5&sort=discount-desc'), false);
  assert.equal(hasSuspiciousQueryPattern('token=unsub.abc123.def456'), false);
});

test('hasSuspiciousPayloadKey detects prototype pollution keys safely', () => {
  const protoPayload = JSON.parse('{"name":"safe","__proto__":{"polluted":true}}');
  assert.equal(hasSuspiciousPayloadKey(protoPayload), true);
  assert.equal(hasSuspiciousPayloadKey({ nested: { constructor: {} } }), true);
  assert.equal(hasSuspiciousPayloadKey({ delivery: { city: 'Bengaluru', postalCode: '560038' } }), false);
  assert.equal(hasSuspiciousPayloadKey(null), false);
});

test('isTrustedOrigin validates Origin against Host, X-Forwarded-Host, and APP_URL', () => {
  assert.equal(isTrustedOrigin(undefined, 'localhost:3000', undefined, undefined), true);
  assert.equal(isTrustedOrigin('null', 'localhost:3000', undefined, undefined), false);
  assert.equal(isTrustedOrigin('http://localhost:3000', 'localhost:3000', undefined, undefined), true);
  assert.equal(
    isTrustedOrigin(
      'https://ais-dev-example.run.app',
      '127.0.0.1:3000',
      'ais-dev-example.run.app',
      undefined
    ),
    true
  );
  assert.equal(
    isTrustedOrigin(
      'https://ais-pre-example.run.app',
      '127.0.0.1:3000',
      undefined,
      'https://ais-pre-example.run.app'
    ),
    true
  );
  assert.equal(
    isTrustedOrigin('https://evil.example', 'localhost:3000', 'ais-dev-example.run.app', undefined),
    false
  );
});

test('SlidingWindowLimiter enforces per-key quotas and resets after window expiry', () => {
  const limiter = new SlidingWindowLimiter({ windowMs: 1000, max: 2 });
  assert.equal(limiter.check('ip:1', 100).allowed, true);
  assert.equal(limiter.check('ip:1', 200).allowed, true);
  const blocked = limiter.check('ip:1', 300);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 1);

  // Separate key is independent
  assert.equal(limiter.check('ip:2', 300).allowed, true);

  // Resets after window passes
  assert.equal(limiter.check('ip:1', 1200).allowed, true);
});
