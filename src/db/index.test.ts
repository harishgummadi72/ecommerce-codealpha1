import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasDatabaseConfig, resolvePostgresConnectionUrl } from './index.ts';

test('resolvePostgresConnectionUrl resolves standard and prefixed Neon/Vercel Postgres env vars', () => {
  assert.equal(
    resolvePostgresConnectionUrl({ DATABASE_URL: 'postgresql://u:p@host/db' }),
    'postgresql://u:p@host/db'
  );
  assert.equal(
    resolvePostgresConnectionUrl({ POSTGRES_URL: 'postgres://u:p@host/db' }),
    'postgres://u:p@host/db'
  );
  assert.equal(
    resolvePostgresConnectionUrl({ STORAGE_DATABASE_URL: 'postgresql://u:p@neon/db?sslmode=require' }),
    'postgresql://u:p@neon/db?sslmode=require'
  );
  assert.equal(
    resolvePostgresConnectionUrl({ NEON_CUSTOM_POSTGRES_URL: 'postgresql://u:p@neon/db' }),
    'postgresql://u:p@neon/db'
  );
  // Ignores non-postgres dashboard URLs
  assert.equal(
    resolvePostgresConnectionUrl({ DATABASE_URL: 'https://vercel.com/dashboard/storage' }),
    undefined
  );
});

test('hasDatabaseConfig detects either URL or discrete SQL_* variables', () => {
  assert.equal(hasDatabaseConfig({}), false);
  assert.equal(hasDatabaseConfig({ DATABASE_URL: 'https://not-a-db.example' }), false);
  assert.equal(hasDatabaseConfig({ DATABASE_URL: 'postgresql://u:p@host/db' }), true);
  assert.equal(
    hasDatabaseConfig({ SQL_HOST: '/cloudsql/x', SQL_USER: 'app', SQL_DB_NAME: 'forma' }),
    true
  );
});
