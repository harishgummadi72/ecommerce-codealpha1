import { sql } from 'drizzle-orm';
import { DatabaseConfigError, db, hasDatabaseConfig, pool } from './index.ts';
import { products } from './schema.ts';
import { SEED_PRODUCTS } from './seed-data.ts';

let readyPromise: Promise<void> | null = null;
let readyConfirmed = false;

async function tablesAlreadyExist(): Promise<boolean> {
  try {
    await pool.query(
      `SELECT id, uid, email, display_name, password_hash, auth_provider, marketing_opt_in, age_confirmed_at, privacy_accepted_at, unsubscribed_at, created_at FROM users LIMIT 0;`
    );
    await pool.query(`SELECT id FROM products LIMIT 0;`);
    await pool.query(`SELECT id FROM addresses LIMIT 0;`);
    await pool.query(`SELECT id FROM orders LIMIT 0;`);
    await pool.query(`SELECT id FROM order_items LIMIT 0;`);
    return true;
  } catch (error: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    // 42P01 = undefined_table, 42703 = undefined_column -> run idempotent schema setup.
    if (code === '42P01' || code === '42703') {
      return false;
    }
    throw error;
  }
}

async function createSchemaIfMissing(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id serial PRIMARY KEY,
      uid text NOT NULL UNIQUE,
      email text NOT NULL,
      display_name text NOT NULL DEFAULT '',
      password_hash text,
      auth_provider text NOT NULL DEFAULT 'google',
      marketing_opt_in boolean NOT NULL DEFAULT false,
      age_confirmed_at timestamp,
      privacy_accepted_at timestamp,
      unsubscribed_at timestamp,
      created_at timestamp NOT NULL DEFAULT now()
    );
  `);

  // Safe column upgrades for any pre-existing older schema.
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider text NOT NULL DEFAULT 'google';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_opt_in boolean NOT NULL DEFAULT false;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS age_confirmed_at timestamp;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamp;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS unsubscribed_at timestamp;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id text PRIMARY KEY,
      name text NOT NULL,
      category text NOT NULL,
      subtitle text NOT NULL,
      description text NOT NULL,
      price_paise integer NOT NULL,
      mrp_paise integer NOT NULL DEFAULT 0,
      brand text NOT NULL DEFAULT 'Forma',
      rating_tenths integer NOT NULL DEFAULT 47,
      review_count integer NOT NULL DEFAULT 120,
      offer_tag text NOT NULL DEFAULT '',
      offers_json text NOT NULL DEFAULT '[]',
      highlights_json text NOT NULL DEFAULT '[]',
      delivery_eta text NOT NULL DEFAULT 'Free delivery in 2–3 days',
      warranty text NOT NULL DEFAULT '1-year official India warranty',
      stock integer NOT NULL DEFAULT 0,
      image text NOT NULL,
      image_alt text NOT NULL,
      materials text NOT NULL,
      finish text NOT NULL,
      featured boolean NOT NULL DEFAULT false,
      specs_json text NOT NULL DEFAULT '[]',
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS addresses (
      id serial PRIMARY KEY,
      user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label text NOT NULL DEFAULT 'Home',
      full_name text NOT NULL,
      phone text NOT NULL,
      address_line1 text NOT NULL,
      city text NOT NULL,
      state text NOT NULL,
      postal_code text NOT NULL,
      is_default boolean NOT NULL DEFAULT false,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id serial PRIMARY KEY,
      reference text NOT NULL UNIQUE,
      user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      customer_name text NOT NULL,
      customer_email text NOT NULL,
      phone text NOT NULL,
      address_line1 text NOT NULL,
      city text NOT NULL,
      state text NOT NULL,
      postal_code text NOT NULL,
      payment_method text NOT NULL,
      status text NOT NULL DEFAULT 'Confirmed',
      tracking_number text NOT NULL DEFAULT '',
      tracking_stage text NOT NULL DEFAULT 'confirmed',
      estimated_delivery text NOT NULL DEFAULT 'Arriving in 2–3 days',
      email_status text NOT NULL DEFAULT 'saved_in_app',
      email_sent_at timestamp,
      subtotal_paise integer NOT NULL,
      shipping_paise integer NOT NULL,
      total_paise integer NOT NULL,
      created_at timestamp NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id serial PRIMARY KEY,
      order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id text NOT NULL REFERENCES products(id),
      product_name text NOT NULL,
      unit_price_paise integer NOT NULL,
      quantity integer NOT NULL,
      line_total_paise integer NOT NULL
    );
  `);
}

async function runBootstrap(): Promise<void> {
  if (!hasDatabaseConfig()) {
    throw new DatabaseConfigError(
      'Database is not connected yet. In Vercel, connect your Neon store under Project → Storage and redeploy.'
    );
  }

  // Only run DDL when tables/columns are missing so least-privilege app roles never fail.
  const exists = await tablesAlreadyExist();
  if (!exists) {
    await createSchemaIfMissing();
  }

  // Automatically seed all 37 catalog items if products table is empty.
  const countRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products);
  const existingCount = Number(countRows[0]?.count ?? 0);

  if (existingCount === 0 && SEED_PRODUCTS.length > 0) {
    await db
      .insert(products)
      .values(
        SEED_PRODUCTS.map((item) => ({
          id: item.id,
          name: item.name,
          brand: item.brand,
          category: item.category,
          subtitle: item.subtitle,
          description: item.description,
          pricePaise: item.pricePaise,
          mrpPaise: item.mrpPaise,
          ratingTenths: item.ratingTenths,
          reviewCount: item.reviewCount,
          offerTag: item.offerTag,
          offersJson: JSON.stringify(item.offers),
          highlightsJson: JSON.stringify(item.highlights),
          deliveryEta: item.deliveryEta,
          warranty: item.warranty,
          stock: item.stock,
          image: item.image,
          imageAlt: item.imageAlt,
          materials: item.materials,
          finish: item.finish,
          featured: item.featured,
          specsJson: JSON.stringify(item.specs),
        }))
      )
      .onConflictDoNothing();
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (readyConfirmed) return;
  if (!readyPromise) {
    readyPromise = runBootstrap()
      .then(() => {
        readyConfirmed = true;
      })
      .catch((error) => {
        readyPromise = null;
        throw error;
      });
  }
  await readyPromise;
}
