import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  isLocalSessionToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './local-auth.ts';

test('hashPassword and verifyPassword securely verify matching and mismatched passwords', async () => {
  const hash = await hashPassword('FormaDesk!2026');
  assert.match(hash, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
  assert.notEqual(hash, await hashPassword('FormaDesk!2026'));

  assert.equal(await verifyPassword('FormaDesk!2026', hash), true);
  assert.equal(await verifyPassword('WrongPassword!1', hash), false);
  assert.equal(await verifyPassword('FormaDesk!2026', null), false);
  assert.equal(await verifyPassword('FormaDesk!2026', 'malformed'), false);
});

test('signSessionToken and verifySessionToken reject tampered and malformed tokens', () => {
  const token = signSessionToken(
    { uid: 'email_123', email: 'test@example.com', name: 'Ananya Rao' },
    true
  );
  assert.equal(isLocalSessionToken(token), true);
  assert.equal(isLocalSessionToken('eyJhbGciOiJSUzI1NiJ9.foo.bar'), false);

  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.uid, 'email_123');
  assert.equal(verified.email, 'test@example.com');
  assert.equal(verified.name, 'Ananya Rao');
  assert.equal(verified.provider, 'password');

  const tampered = token.slice(0, -2) + (token.endsWith('aa') ? 'bb' : 'aa');
  assert.equal(verifySessionToken(tampered), null);
  assert.equal(verifySessionToken('local.invalid'), null);
});
