import type { NextFunction, Request, Response } from 'express';

const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MAX_URL_LENGTH = 2048;

const BLOCKED_PATH_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\0|%00/i, reason: 'null-byte' },
  { pattern: /\.\.(?:\/|\\)|%2e%2e(?:%2f|%5c|\/|\\)/i, reason: 'path-traversal' },
  { pattern: /^\/(?:\.env|\.git|\.htaccess|\.htpasswd|\.svn|\.hg|\.ssh|\.aws)(?:$|\/|\.)/i, reason: 'hidden-secret-file' },
  { pattern: /^\/(?:wp-admin|wp-login\.php|wp-includes|wp-content|phpmyadmin|pma|adminer|xmlrpc\.php|cgi-bin)(?:$|\/)/i, reason: 'scanner-probe' },
  { pattern: /^\/(?:server\.ts|package\.json|package-lock\.json|bun\.lock|tsconfig\.json|vite\.config\.ts|firebase-applet-config\.json|metadata\.json)(?:$|\?)/i, reason: 'server-config-file' },
  { pattern: /^\/src\/(?:db|middleware)(?:$|\/)/i, reason: 'internal-source-path' },
  { pattern: /^\/src\/lib\/(?:firebase-admin|local-auth|email)\.ts(?:$|\?)/i, reason: 'internal-server-module' },
  { pattern: /\.(?:sql|dump|bak|old|orig|swp|pem|key|p12|pfx|crt|ini|log)(?:$|\?)/i, reason: 'sensitive-extension' },
];

const SUSPICIOUS_QUERY_PATTERNS: RegExp[] = [
  /<\s*script\b/i,
  /javascript\s*:/i,
  /\bon(?:error|load|click|mouseover)\s*=/i,
  /\bunion\s+(?:all\s+)?select\b/i,
  /\bdrop\s+table\b/i,
  /\bdelete\s+from\b/i,
  /\bxp_cmdshell\b/i,
  /(?:--|#)\s*$/m,
  /;\s*(?:select|insert|update|delete|drop|alter|exec)\b/i,
];

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function safeDecodeRepeatedly(value: string, maxPasses = 2): string {
  let current = value;
  for (let i = 0; i < maxPasses; i++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

export function isAllowedMethod(method: string): boolean {
  return ALLOWED_METHODS.has(method.toUpperCase());
}

export function hasBlockedPathOrProbe(
  rawUrl: string,
  options: { isProd?: boolean } = {}
): { blocked: boolean; reason?: string } {
  const isProd = options.isProd ?? true;
  if (!rawUrl || rawUrl.length > MAX_URL_LENGTH) {
    return { blocked: true, reason: 'url-too-long' };
  }

  const decodedFull = safeDecodeRepeatedly(rawUrl);
  const queryIdx = decodedFull.indexOf('?');
  const pathOnly = queryIdx === -1 ? decodedFull : decodedFull.slice(0, queryIdx);
  const queryOnly = queryIdx === -1 ? '' : decodedFull.slice(queryIdx + 1);

  // In Vite dev mode, client code imports public Firebase web config as an ES module (?import).
  // Raw downloads without ?import and ALL requests in production remain blocked.
  const isVitePublicConfigImport =
    !isProd &&
    pathOnly === '/firebase-applet-config.json' &&
    /(?:^|&)import(?:$|=|&)/.test(queryOnly);

  if (isProd && /^\/src(?:$|\/)/i.test(pathOnly)) {
    return { blocked: true, reason: 'internal-source-path' };
  }

  for (const candidate of [rawUrl, decodedFull, pathOnly]) {
    for (const rule of BLOCKED_PATH_PATTERNS) {
      if (isVitePublicConfigImport && rule.reason === 'server-config-file') {
        continue;
      }
      if (rule.pattern.test(candidate)) {
        return { blocked: true, reason: rule.reason };
      }
    }
  }

  return { blocked: false };
}

export function hasSuspiciousQueryPattern(rawQuery: string): boolean {
  if (!rawQuery) return false;
  const decoded = safeDecodeRepeatedly(rawQuery);
  return SUSPICIOUS_QUERY_PATTERNS.some((pattern) => pattern.test(decoded));
}

export function hasSuspiciousPayloadKey(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => hasSuspiciousPayloadKey(item, depth + 1));
  }

  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (DANGEROUS_KEYS.has(key)) return true;
    if (hasSuspiciousPayloadKey(record[key], depth + 1)) return true;
  }
  return false;
}

function extractHostname(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.split(',')[0]?.trim();
  if (!trimmed) return null;
  try {
    const withScheme = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
    return new URL(withScheme).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function isTrustedOrigin(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  forwardedHostHeader: string | undefined,
  appUrlEnv: string | undefined
): boolean {
  // Non-browser clients or same-origin GETs may omit Origin.
  if (!originHeader) return true;
  if (originHeader === 'null') return false;

  const originHost = extractHostname(originHeader);
  if (!originHost) return false;

  const allowedHosts = new Set<string>();
  const host = extractHostname(hostHeader);
  const forwardedHost = extractHostname(forwardedHostHeader);
  const appHost = extractHostname(appUrlEnv);

  if (host) allowedHosts.add(host);
  if (forwardedHost) allowedHosts.add(forwardedHost);
  if (appHost) allowedHosts.add(appHost);

  return allowedHosts.has(originHost);
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSec: number;
}

export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();
  private readonly windowMs: number;
  private readonly max: number;
  private readonly maxKeys: number;

  constructor(options: { windowMs: number; max: number; maxKeys?: number }) {
    this.windowMs = options.windowMs;
    this.max = options.max;
    this.maxKeys = options.maxKeys ?? 10_000;
  }

  private prune(now: number): void {
    if (this.buckets.size < this.maxKeys) return;
    for (const [key, entry] of this.buckets) {
      if (entry.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
    if (this.buckets.size >= this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (typeof oldestKey === 'string') this.buckets.delete(oldestKey);
    }
  }

  check(key: string, now = Date.now()): RateLimitResult {
    const safeKey = key || 'unknown';
    const existing = this.buckets.get(safeKey);
    if (!existing || existing.resetAt <= now) {
      this.prune(now);
      this.buckets.set(safeKey, { count: 1, resetAt: now + this.windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, this.max - 1),
        limit: this.max,
        retryAfterSec: 0,
      };
    }

    if (existing.count >= this.max) {
      return {
        allowed: false,
        remaining: 0,
        limit: this.max,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, this.max - existing.count),
      limit: this.max,
      retryAfterSec: 0,
    };
  }
}

export function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function createRateLimitMiddleware(options: {
  name: string;
  windowMs: number;
  max: number;
  message?: string;
}) {
  const limiter = new SlidingWindowLimiter({
    windowMs: options.windowMs,
    max: options.max,
  });

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${options.name}:${getClientIp(req)}`;
    const result = limiter.check(key);

    res.setHeader('RateLimit-Limit', String(result.limit));
    res.setHeader('RateLimit-Remaining', String(result.remaining));

    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
      res.status(429).json({
        error:
          options.message ??
          'Too many requests from this connection. Please pause briefly and try again.',
      });
      return;
    }

    next();
  };
}

export function securityHeaders(isProd: boolean) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Download-Options', 'noopen');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      // Avoid X-Frame-Options so embedded storefront previews continue to render cleanly.
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          "img-src 'self' data: blob: https:",
          "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://*.firebaseapp.com https://*.googleapis.com",
          "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
          "object-src 'none'",
          "base-uri 'self'",
        ].join('; ')
      );
    }

    next();
  };
}

export function createRequestFirewall(isProd: boolean) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!isAllowedMethod(req.method)) {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const rawUrl = req.originalUrl || req.url || '/';
    const probe = hasBlockedPathOrProbe(rawUrl, { isProd });
    if (probe.blocked) {
      res.status(probe.reason === 'url-too-long' ? 414 : 403).json({
        error: 'Request blocked by security policy.',
      });
      return;
    }

    if (rawUrl.startsWith('/api')) {
      const queryIdx = rawUrl.indexOf('?');
      if (queryIdx !== -1 && hasSuspiciousQueryPattern(rawUrl.slice(queryIdx + 1))) {
        res.status(400).json({ error: 'Invalid query parameters.' });
        return;
      }

      if (hasSuspiciousPayloadKey(req.query) || hasSuspiciousPayloadKey(req.body)) {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }
    }

    next();
  };
}

export const requestFirewall = createRequestFirewall(true);

export function originGuard(req: Request, res: Response, next: NextFunction): void {
  if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  const forwardedHost =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host']
      : undefined;

  if (!isTrustedOrigin(origin, host, forwardedHost, process.env['APP_URL'])) {
    res.status(403).json({ error: 'Cross-origin request denied.' });
    return;
  }

  next();
}

export function jsonErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!err || typeof err !== 'object') {
    next(err);
    return;
  }

  const errorObj = err as { type?: string; status?: number; statusCode?: number };
  if (errorObj.type === 'entity.too.large' || errorObj.status === 413) {
    res.status(413).json({ error: 'Request payload is too large.' });
    return;
  }

  if (errorObj instanceof SyntaxError && (errorObj.status === 400 || errorObj.statusCode === 400)) {
    res.status(400).json({ error: 'Malformed JSON payload.' });
    return;
  }

  next(err);
}
