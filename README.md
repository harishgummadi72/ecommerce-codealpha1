# Forma — Audio & Desk Objects Storefront

Forma is a responsive online store for small-batch audio equipment, task lighting, and desk accessories priced in Indian Rupees (INR, ₹). It features a 3D sliding opening showcase, a live PostgreSQL-backed catalog, shopping bag management, simulated checkout with atomic stock verification, and authenticated order history.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, TypeScript
- **Backend**: Node.js, Express (`server.ts` run via `tsx`)
- **Database**: PostgreSQL with Drizzle ORM (`pg`, `drizzle-orm`, `drizzle-kit`)
- **Authentication**: Firebase Authentication (Google Sign-In popup) with server-side ID token verification via `firebase-admin`

## Project Structure

- `server.ts` — Express server serving `/api/*` routes and Vite middleware in development
- `src/db/schema.ts` — PostgreSQL schema (`users`, `products`, `orders`, `order_items`)
- `src/db/index.ts` — Lazy `pg.Pool` connection configured with discrete `SQL_*` environment variables
- `src/db/drizzle.config.ts` — Drizzle Kit configuration for pushing schema changes
- `src/db/queries.ts` — Parameterized query layer and transactional checkout stock decrement
- `src/db/seed-data.ts` & `src/db/seed.ts` — Sample catalog data (5 products in INR paise) and idempotent seed script
- `src/middleware/auth.ts` — Bearer token verification middleware for protected API routes
- `src/lib/firebase.ts` & `src/lib/firebase-admin.ts` — Client and server Firebase setup
- `src/utils/catalog.ts` — Currency formatting (`en-IN`), filtering, sorting, and cart total calculations
- `src/utils/orders.ts` — Delivery validation, order item merging, and authoritative server-side total calculation
- `src/utils/showcase.ts` — Opening 3D slide showcase helpers
- `src/components/` — Storefront UI components (`OpeningShowcase`, `Header`, `HeroSection`, `ProductCard`, `ProductModal`, `CartDrawer`, `CheckoutModal`, `AccountModal`, `CraftSection`, `Footer`)

## Environment Variables

Configure the following environment variables locally (in AI Studio, these are injected automatically for the Cloud SQL instance):

```env
SQL_HOST=/path/to/postgres/socket-or-host
SQL_USER=your_app_db_user
SQL_PASSWORD=your_app_db_password
SQL_DB_NAME=your_db_name
SQL_ADMIN_USER=your_admin_db_user
SQL_ADMIN_PASSWORD=your_admin_db_password
```

Ensure `firebase-applet-config.json` exists in the project root with your Firebase project settings.

## Setup & Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Push the PostgreSQL schema**:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts --force
   ```
3. **Seed sample products** (idempotent — safe to run repeatedly):
   ```bash
   npx tsx src/db/seed.ts
   ```
4. **Start the development server** (port `3000`):
   ```bash
   npm run dev
   ```
5. **Production build & start**:
   ```bash
   npm run build
   npm start
   ```

## API Endpoints

- `GET /api/products` — Public catalog query (supports optional `category`, `q`, `sort`)
- `GET /api/products/:id` — Public single-product details
- `GET /api/auth/me` — Protected; verifies Firebase ID token and syncs the user record
- `GET /api/orders` — Protected; returns the signed-in user's orders newest first
- `POST /api/orders` — Protected; validates delivery details and items, re-calculates totals from live database prices, atomically checks and decrements stock inside a transaction, and persists the order (`409` if stock is insufficient)

## Security & Application Firewall

- **Security headers**: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`, `X-DNS-Prefetch-Control`, plus production `Strict-Transport-Security` and `Content-Security-Policy`
- **Request firewall** (`src/middleware/firewall.ts`): blocks unsafe HTTP methods (`TRACE`/`TRACK`/`CONNECT`), path traversal, null bytes, secret/config file probes (`.env`, `.git`, `*.sql`, `*.pem`, `server.ts`, etc.), suspicious SQLi/XSS query patterns, and prototype-pollution keys
- **Tiered rate limiting**: per-IP sliding-window limits across global API reads (`180/min`), write/account mutations (`40/min`), and strict authentication/unsubscribe limits (`20/5min`) with standard `RateLimit-*` and `Retry-After` headers
- **Origin guard**: validates `Origin` against `Host`, `X-Forwarded-Host`, and `APP_URL` on state-changing `/api/*` requests
- **Safe errors & data handling**: parameterized Drizzle SQL queries, `scrypt` salted password hashes, HMAC-signed session/unsubscribe tokens, clean JSON errors without stack traces or internal error messages, and protected `.gitignore` rules

## Tests

Run the full unit test suite (auth, catalog, compliance, firewall, magnetic tilt, orders, and opening showcase):

```bash
npx tsx --test src/lib/local-auth.test.ts src/middleware/firewall.test.ts src/utils/authUi.test.ts src/utils/catalog.test.ts src/utils/compliance.test.ts src/utils/magneticTilt.test.ts src/utils/orders.test.ts src/utils/showcase.test.ts
```

Type-check the codebase:

```bash
npm run lint
```

## Notes & Limitations

- **Simulated payments**: Checkout lets buyers choose Card, UPI, or Cash on Delivery in demo mode. No real payment gateway is charged.
- **Authentication methods**: Supports both email/password registration & sign-in (with required privacy/age consent checkboxes) and Google Sign-In via Firebase popup.
- **Opening showcase bypass**: Append `?autostart=1` or `?skipIntro=1` to the URL to jump directly to the storefront home page. Use the **Opening showcase** link in the footer to replay it anytime.
