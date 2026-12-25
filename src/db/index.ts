import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConfigError';
  }
}

const KNOWN_URL_VARS = [
  'DATABASE_URL',
  'POSTGRES_URL',
  'DATABASE_URL_UNPOOLED',
  'POSTGRES_URL_NON_POOLING',
  'POSTGRES_PRISMA_URL',
  'STORAGE_DATABASE_URL',
  'STORAGE_POSTGRES_URL',
];

export function resolvePostgresConnectionUrl(
  env: Record<string, string | undefined> = process.env
): string | undefined {
  for (const key of KNOWN_URL_VARS) {
    const value = env[key]?.trim();
    if (value && /^postgres(ql)?:\/\//i.test(value)) {
      return value;
    }
  }

  for (const [key, raw] of Object.entries(env)) {
    if (!/(?:^|_)(?:DATABASE_URL|POSTGRES_URL)$/i.test(key)) continue;
    const value = raw?.trim();
    if (value && /^postgres(ql)?:\/\//i.test(value)) {
      return value;
    }
  }

  return undefined;
}

export function hasDatabaseConfig(
  env: Record<string, string | undefined> = process.env
): boolean {
  if (resolvePostgresConnectionUrl(env)) return true;
  return Boolean(
    env['SQL_HOST']?.trim() &&
      env['SQL_USER']?.trim() &&
      env['SQL_DB_NAME']?.trim()
  );
}

export function createPool(): Pool {
  if (!global._postgresPool) {
    const connectionString = resolvePostgresConnectionUrl();
    const sqlHost = process.env['SQL_HOST']?.trim();
    const isLocalOrSocket =
      !sqlHost ||
      sqlHost.startsWith('/') ||
      sqlHost === 'localhost' ||
      sqlHost === '127.0.0.1';

    global._postgresPool = connectionString
      ? new Pool({
          connectionString,
          ssl: /localhost|127\.0\.0\.1/.test(connectionString)
            ? false
            : { rejectUnauthorized: false },
          max: 10,
          connectionTimeoutMillis: 15000,
        })
      : new Pool({
          host: sqlHost,
          user: process.env['SQL_USER'],
          password: process.env['SQL_PASSWORD'],
          database: process.env['SQL_DB_NAME'],
          ssl: isLocalOrSocket ? false : { rejectUnauthorized: false },
          max: 10,
          connectionTimeoutMillis: 15000,
        });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
}

export const pool = createPool();
export const db = drizzle(pool, { schema });
