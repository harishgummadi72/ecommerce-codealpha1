import {
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const KEY_LEN = 64;
const LOCAL_TOKEN_PREFIX = 'local.';

// In-memory signing fallback when SESSION_SECRET is unset (never hardcoded).
const EPHEMERAL_SECRET = randomBytes(32);

function getSigningSecret(): Buffer | string {
  const configured = process.env['SESSION_SECRET']?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

export interface LocalSessionPayload {
  uid: string;
  email: string;
  name: string;
  provider: 'password';
  exp: number;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, KEY_LEN)) as Buffer;
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;

  try {
    const expected = Buffer.from(hashHex, 'hex');
    if (expected.length !== KEY_LEN) return false;
    const derived = (await scryptAsync(password, saltHex, KEY_LEN)) as Buffer;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function isLocalSessionToken(token: string): boolean {
  return token.startsWith(LOCAL_TOKEN_PREFIX);
}

export function signSessionToken(
  user: { uid: string; email: string; name: string },
  rememberMe = true
): string {
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const payload: LocalSessionPayload = {
    uid: user.uid,
    email: user.email,
    name: user.name,
    provider: 'password',
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${LOCAL_TOKEN_PREFIX}${encoded}.${signature}`;
}

export function verifySessionToken(token: string): LocalSessionPayload | null {
  if (!isLocalSessionToken(token)) return null;
  const body = token.slice(LOCAL_TOKEN_PREFIX.length);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!encoded || !providedSig) return null;

  const expectedSig = createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<LocalSessionPayload>;

    if (
      typeof parsed.uid !== 'string' ||
      !parsed.uid ||
      typeof parsed.email !== 'string' ||
      typeof parsed.name !== 'string' ||
      parsed.provider !== 'password' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed as LocalSessionPayload;
  } catch {
    return null;
  }
}

const UNSUB_PREFIX = 'unsub.';

export function signUnsubscribeToken(email: string): string {
  const normalized = email.trim().toLowerCase();
  const secret = process.env['UNSUBSCRIBE_SECRET']?.trim() || getSigningSecret();
  const payload = Buffer.from(
    JSON.stringify({ email: normalized, scope: 'email_unsubscribe' }),
    'utf8'
  ).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${UNSUB_PREFIX}${payload}.${sig}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  if (!token || typeof token !== 'string' || !token.startsWith(UNSUB_PREFIX)) {
    return null;
  }
  const body = token.slice(UNSUB_PREFIX.length);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!encoded || !providedSig) return null;

  const secret = process.env['UNSUBSCRIBE_SECRET']?.trim() || getSigningSecret();
  const expectedSig = createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { email?: unknown; scope?: unknown };
    if (
      parsed.scope !== 'email_unsubscribe' ||
      typeof parsed.email !== 'string' ||
      !parsed.email.includes('@') ||
      parsed.email.length > 200
    ) {
      return null;
    }
    return parsed.email.trim().toLowerCase();
  } catch {
    return null;
  }
}

