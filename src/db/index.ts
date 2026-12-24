import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const connectionString =
      process.env['DATABASE_URL']?.trim() || process.env['POSTGRES_URL']?.trim();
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
};

const pool = createPool();
export const db = drizzle(pool, { schema });
