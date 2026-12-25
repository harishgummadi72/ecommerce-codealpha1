import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createRateLimitMiddleware,
  createRequestFirewall,
  jsonErrorHandler,
  originGuard,
  securityHeaders,
} from './src/middleware/firewall.ts';
import {
  AddressChangeNotAllowedError,
  AuthConflictError,
  OrderNotFoundError,
  StockConflictError,
  createAddressForUid,
  createOrderTransaction,
  deleteAccountForUid,
  deleteAddressForUid,
  exportUserDataForUid,
  findAuthUserByEmail,
  getOrCreateUser,
  getOrderByIdForUid,
  getProductById,
  listAddressesForUid,
  listOrdersForFirebaseUid,
  listProducts,
  registerPasswordUser,
  setDefaultAddressForUid,
  unsubscribeUserByEmail,
  updateAddressForUid,
  updateOrderAddressForUid,
  updateOrderEmailStatus,
  updateUserPreferencesByUid,
} from './src/db/queries.ts';
import { ensureDatabaseReady } from './src/db/bootstrap.ts';
import { DatabaseConfigError } from './src/db/index.ts';
import { dispatchOrderConfirmationEmail } from './src/lib/email.ts';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifyUnsubscribeToken,
} from './src/lib/local-auth.ts';
import { validateEmail } from './src/utils/catalog.ts';
import {
  BUSINESS_DETAILS,
  escapeHtmlServer,
  isSafeDeletionConfirmation,
  validateRegistrationConsents,
} from './src/utils/compliance.ts';
import {
  validateAddressInput,
  validateDeliveryDetails,
  validateOrderItems,
} from './src/utils/orders.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT'] ?? 3000);
const isProd = process.env['NODE_ENV'] === 'production';

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders(isProd));
app.use(express.json({ limit: '64kb' }));
app.use(jsonErrorHandler);
app.use(createRequestFirewall(isProd));

const globalApiLimiter = createRateLimitMiddleware({
  name: 'api-global',
  windowMs: 60 * 1000,
  max: 180,
});

const authRateLimiter = createRateLimitMiddleware({
  name: 'auth-strict',
  windowMs: 5 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.',
});

const writeRateLimiter = createRateLimitMiddleware({
  name: 'api-write',
  windowMs: 60 * 1000,
  max: 40,
  message: 'Too many requests in a short window. Please wait a moment and try again.',
});

const unsubscribeRateLimiter = createRateLimitMiddleware({
  name: 'email-unsub',
  windowMs: 5 * 60 * 1000,
  max: 20,
});

app.use('/api', globalApiLimiter);
app.use('/api', originGuard);

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Automatically initialize tables and seed products on a fresh database (runs once per instance).
app.use('/api', async (req: Request, res: Response, next) => {
  if (req.path === '/health' || req.path === '/auth/forgot-password') {
    next();
    return;
  }
  try {
    await ensureDatabaseReady();
    next();
  } catch (error: unknown) {
    console.error('Database bootstrap failed:', error);
    if (error instanceof DatabaseConfigError) {
      res.status(503).json({ error: error.message });
      return;
    }
    res.status(503).json({
      error: 'Database is temporarily unavailable or still starting up. Please try again in a few seconds.',
    });
  }
});

app.get('/api/products', async (req: Request, res: Response) => {
  try {
    const category =
      typeof req.query['category'] === 'string'
        ? req.query['category']
        : undefined;
    const query =
      typeof req.query['q'] === 'string' ? req.query['q'] : undefined;
    const sort =
      typeof req.query['sort'] === 'string' ? req.query['sort'] : undefined;

    const products = await listProducts({ category, query, sort });
    res.json({ products });
  } catch (error: unknown) {
    console.error('GET /api/products failed:', error);
    res.status(500).json({ error: 'Unable to load products right now.' });
  }
});

app.get('/api/products/:id', async (req: Request, res: Response) => {
  try {
    const id = typeof req.params['id'] === 'string' ? req.params['id'].trim() : '';
    if (!id || id.length > 100) {
      res.status(400).json({ error: 'Invalid product identifier.' });
      return;
    }

    const product = await getProductById(id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    res.json({ product });
  } catch (error: unknown) {
    console.error('GET /api/products/:id failed:', error);
    res.status(500).json({ error: 'Unable to load product right now.' });
  }
});

app.post('/api/auth/register', authRateLimiter, async (req: Request, res: Response) => {

  try {
    const body = req.body as Record<string, unknown> | undefined;
    const rawName = typeof body?.['name'] === 'string' ? body['name'].trim() : '';
    const rawEmail = typeof body?.['email'] === 'string' ? body['email'].trim() : '';
    const rawPassword = typeof body?.['password'] === 'string' ? body['password'] : '';
    const rememberMe = body?.['rememberMe'] !== false;
    const ageConfirmed = body?.['ageConfirmed'] === true;
    const privacyAccepted = body?.['privacyAccepted'] === true;
    const marketingOptIn = body?.['marketingOptIn'] === true;

    if (rawName.length < 2 || rawName.length > 100) {
      res.status(400).json({ error: 'Please enter your full name (2–100 characters).' });
      return;
    }
    if (!validateEmail(rawEmail) || rawEmail.length > 200) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    const consentCheck = validateRegistrationConsents({
      ageConfirmed,
      privacyAccepted,
    });
    if (!consentCheck.ok) {
      res.status(400).json({ error: consentCheck.error });
      return;
    }

    const now = new Date();
    const passwordHash = await hashPassword(rawPassword);
    const user = await registerPasswordUser({
      displayName: rawName,
      email: rawEmail,
      passwordHash,
      marketingOptIn,
      ageConfirmedAt: now,
      privacyAcceptedAt: now,
    });

    const token = signSessionToken(
      { uid: user.uid, email: user.email, name: user.displayName },
      rememberMe
    );

    res.status(201).json({
      token,
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        provider: 'password',
        marketingOptIn: user.marketingOptIn,
        ageConfirmedAt: user.ageConfirmedAt?.toISOString() ?? null,
        privacyAcceptedAt: user.privacyAcceptedAt?.toISOString() ?? null,
        unsubscribedAt: user.unsubscribedAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    if (error instanceof AuthConflictError) {
      res.status(409).json({ error: error.message });
      return;
    }
    console.error('POST /api/auth/register failed:', error);
    res.status(500).json({ error: 'Unable to create your account right now.' });
  }
});

app.post('/api/auth/login', authRateLimiter, async (req: Request, res: Response) => {

  try {
    const body = req.body as Record<string, unknown> | undefined;
    const rawEmail = typeof body?.['email'] === 'string' ? body['email'].trim() : '';
    const rawPassword = typeof body?.['password'] === 'string' ? body['password'] : '';
    const rememberMe = body?.['rememberMe'] !== false;

    if (!validateEmail(rawEmail) || rawPassword.length === 0 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const user = await findAuthUserByEmail(rawEmail);
    if (!user || !user.passwordHash) {
      res.status(401).json({
        error: 'The email or password does not match an existing account.',
      });
      return;
    }

    const valid = await verifyPassword(rawPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({
        error: 'The email or password does not match an existing account.',
      });
      return;
    }

    const token = signSessionToken(
      { uid: user.uid, email: user.email, name: user.displayName },
      rememberMe
    );

    res.json({
      token,
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        provider: 'password',
        marketingOptIn: user.marketingOptIn,
        ageConfirmedAt: user.ageConfirmedAt?.toISOString() ?? null,
        privacyAcceptedAt: user.privacyAcceptedAt?.toISOString() ?? null,
        unsubscribedAt: user.unsubscribedAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error('POST /api/auth/login failed:', error);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.post('/api/auth/forgot-password', authRateLimiter, async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown> | undefined;
  const rawEmail = typeof body?.['email'] === 'string' ? body['email'].trim() : '';
  if (!validateEmail(rawEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address first.' });
    return;
  }
  res.status(501).json({
    error:
      'Password reset emails are not configured yet on this server. Please create a new account or click Continue with Google.',
  });
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName =
      typeof req.user!.name === 'string' ? req.user!.name : '';

    const user = await getOrCreateUser(uid, email, displayName);
    res.json({
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        provider: req.user!.provider,
        marketingOptIn: user.marketingOptIn,
        ageConfirmedAt: user.ageConfirmedAt?.toISOString() ?? null,
        privacyAcceptedAt: user.privacyAcceptedAt?.toISOString() ?? null,
        unsubscribedAt: user.unsubscribedAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error('GET /api/auth/me failed:', error);
    res.status(500).json({ error: 'Unable to load account right now.' });
  }
});

// Privacy & Data Control endpoints
app.patch(
  '/api/account/preferences',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (typeof body?.['marketingOptIn'] !== 'boolean') {
        res.status(400).json({ error: 'Please provide a valid marketingOptIn boolean.' });
        return;
      }
      const updated = await updateUserPreferencesByUid(req.user!.uid, {
        marketingOptIn: body['marketingOptIn'],
      });
      if (!updated) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({
        user: {
          uid: updated.uid,
          email: updated.email,
          displayName: updated.displayName,
          provider: req.user!.provider,
          marketingOptIn: updated.marketingOptIn,
          ageConfirmedAt: updated.ageConfirmedAt?.toISOString() ?? null,
          privacyAcceptedAt: updated.privacyAcceptedAt?.toISOString() ?? null,
          unsubscribedAt: updated.unsubscribedAt?.toISOString() ?? null,
          createdAt: updated.createdAt.toISOString(),
        },
      });
    } catch (error: unknown) {
      console.error('PATCH /api/account/preferences failed:', error);
      res.status(500).json({ error: 'Unable to update email preferences right now.' });
    }
  }
);

app.get(
  '/api/account/export',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const data = await exportUserDataForUid(req.user!.uid);
      if (!data) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="forma-my-data.json"'
      );
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(JSON.stringify(data, null, 2));
    } catch (error: unknown) {
      console.error('GET /api/account/export failed:', error);
      res.status(500).json({ error: 'Unable to export account data right now.' });
    }
  }
);

app.delete('/api/account', writeRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    const confirm = typeof body?.['confirm'] === 'string' ? body['confirm'] : '';
    if (!isSafeDeletionConfirmation(confirm)) {
      res.status(400).json({
        error: 'Please type DELETE to permanently erase your account and data.',
      });
      return;
    }

    const deleted = await deleteAccountForUid(req.user!.uid);
    if (!deleted) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    res.json({ deleted: true });
  } catch (error: unknown) {
    console.error('DELETE /api/account failed:', error);
    res.status(500).json({ error: 'Unable to delete account right now.' });
  }
});

// Signed one-click email unsubscribe endpoint (no session required; verified by HMAC-SHA256)
app.get('/api/email/unsubscribe', unsubscribeRateLimiter, async (req: Request, res: Response) => {
  const token = typeof req.query['token'] === 'string' ? req.query['token'] : '';
  const email = verifyUnsubscribeToken(token);
  if (!email) {
    res
      .status(400)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invalid Unsubscribe Link — Forma</title></head>
<body style="margin:0;padding:40px 20px;background:#4A0E1B;color:#FBF6EE;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;">
  <main style="max-width:520px;margin:0 auto;background:#FDF9F3;color:#2B0A11;border-radius:20px;padding:32px;">
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;color:#4A0E1B;">Unsubscribe link expired or invalid</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#5D3B41;">We could not verify this unsubscribe link. You can manage email preferences anytime inside Forma under Account → Profile.</p>
    <a href="/" style="display:inline-block;padding:10px 20px;border-radius:999px;background:#6E1426;color:#FBF6EE;text-decoration:none;font-size:14px;font-weight:600;">Return to Forma</a>
  </main>
</body>
</html>`);
    return;
  }

  try {
    await unsubscribeUserByEmail(email);
    res
      .status(200)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed — Forma</title></head>
<body style="margin:0;padding:40px 20px;background:#4A0E1B;color:#FBF6EE;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;">
  <main style="max-width:520px;margin:0 auto;background:#FDF9F3;color:#2B0A11;border-radius:20px;padding:32px;">
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;color:#4A0E1B;">You are unsubscribed</h1>
    <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#5D3B41;">
      <strong>${escapeHtmlServer(email)}</strong> has been opted out of optional Forma studio updates and promotional emails.
    </p>
    <p style="margin:0 0 22px;font-size:12px;line-height:1.55;color:#5D3B41;">
      Essential order receipts remain available in your account inbox when you place an order. ${escapeHtmlServer(BUSINESS_DETAILS.legalName)}.
    </p>
    <a href="/" style="display:inline-block;padding:10px 20px;border-radius:999px;background:#6E1426;color:#FBF6EE;text-decoration:none;font-size:14px;font-weight:600;">Return to Forma</a>
  </main>
</body>
</html>`);
  } catch (error: unknown) {
    console.error('GET /api/email/unsubscribe failed:', error);
    res.status(500).send('Unable to process unsubscribe request right now.');
  }
});

app.get('/api/orders', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName =
      typeof req.user!.name === 'string' ? req.user!.name : '';

    await getOrCreateUser(uid, email, displayName);
    const orders = await listOrdersForFirebaseUid(uid);
    res.json({ orders });
  } catch (error: unknown) {
    console.error('GET /api/orders failed:', error);
    res.status(500).json({ error: 'Unable to load orders right now.' });
  }
});

app.post('/api/orders', writeRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    const deliveryCheck = validateDeliveryDetails(body?.['delivery']);
    if (!deliveryCheck.ok) {
      res.status(400).json({ error: deliveryCheck.error });
      return;
    }

    const itemsCheck = validateOrderItems(body?.['items']);
    if (!itemsCheck.ok) {
      res.status(400).json({ error: itemsCheck.error });
      return;
    }

    const uid = req.user!.uid;
    const accountEmail = req.user!.email ?? deliveryCheck.value.customerEmail;
    const accountDisplayName =
      typeof req.user!.name === 'string' && req.user!.name.trim()
        ? req.user!.name.trim()
        : deliveryCheck.value.customerName;

    const order = await createOrderTransaction({
      uid,
      accountEmail,
      accountDisplayName,
      delivery: deliveryCheck.value,
      requestedItems: itemsCheck.value,
    });

    const emailOutcome = await dispatchOrderConfirmationEmail(order, {
      baseUrl: process.env['APP_URL'],
    });
    if (emailOutcome.status === 'sent') {
      await updateOrderEmailStatus(order.id, 'sent');
      order.emailStatus = 'sent';
      order.emailSentAt = new Date().toISOString();
    }

    res.status(201).json({ order, emailNote: emailOutcome.note });
  } catch (error: unknown) {
    if (error instanceof StockConflictError) {
      res.status(409).json({ error: error.message });
      return;
    }
    console.error('POST /api/orders failed:', error);
    res.status(500).json({ error: 'Unable to place order right now.' });
  }
});

app.patch(
  '/api/orders/:id/address',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const orderId = Number(req.params['id']);
      if (!Number.isInteger(orderId) || orderId <= 0) {
        res.status(400).json({ error: 'Invalid order identifier.' });
        return;
      }

      const addressCheck = validateAddressInput(req.body);
      if (!addressCheck.ok) {
        res.status(400).json({ error: addressCheck.error });
        return;
      }

      const order = await updateOrderAddressForUid({
        uid: req.user!.uid,
        orderId,
        address: addressCheck.value,
      });

      res.json({ order });
    } catch (error: unknown) {
      if (error instanceof OrderNotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      if (error instanceof AddressChangeNotAllowedError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('PATCH /api/orders/:id/address failed:', error);
      res.status(500).json({ error: 'Unable to update delivery address.' });
    }
  }
);

app.post(
  '/api/orders/:id/resend-email',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const orderId = Number(req.params['id']);
      if (!Number.isInteger(orderId) || orderId <= 0) {
        res.status(400).json({ error: 'Invalid order identifier.' });
        return;
      }

      const order = await getOrderByIdForUid(req.user!.uid, orderId);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      const outcome = await dispatchOrderConfirmationEmail(order, {
        baseUrl: process.env['APP_URL'],
      });
      if (outcome.status === 'sent') {
        await updateOrderEmailStatus(order.id, 'sent');
        order.emailStatus = 'sent';
        order.emailSentAt = new Date().toISOString();
      }

      res.json({ order, emailStatus: outcome.status, emailNote: outcome.note });
    } catch (error: unknown) {
      console.error('POST /api/orders/:id/resend-email failed:', error);
      res.status(500).json({ error: 'Unable to resend order confirmation email.' });
    }
  }
);

app.get('/api/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName =
      typeof req.user!.name === 'string' ? req.user!.name : '';
    await getOrCreateUser(uid, email, displayName);
    const list = await listAddressesForUid(uid);
    res.json({ addresses: list });
  } catch (error: unknown) {
    console.error('GET /api/addresses failed:', error);
    res.status(500).json({ error: 'Unable to load saved addresses.' });
  }
});

app.post('/api/addresses', writeRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const addressCheck = validateAddressInput(req.body);
    if (!addressCheck.ok) {
      res.status(400).json({ error: addressCheck.error });
      return;
    }

    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName =
      typeof req.user!.name === 'string' ? req.user!.name : addressCheck.value.fullName;

    const address = await createAddressForUid({
      uid,
      accountEmail: email,
      accountDisplayName: displayName,
      address: addressCheck.value,
    });
    const all = await listAddressesForUid(uid);
    res.status(201).json({ address, addresses: all });
  } catch (error: unknown) {
    console.error('POST /api/addresses failed:', error);
    res.status(500).json({ error: 'Unable to save address right now.' });
  }
});

app.put(
  '/api/addresses/:id',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const addressId = Number(req.params['id']);
      if (!Number.isInteger(addressId) || addressId <= 0) {
        res.status(400).json({ error: 'Invalid address identifier.' });
        return;
      }

      const addressCheck = validateAddressInput(req.body);
      if (!addressCheck.ok) {
        res.status(400).json({ error: addressCheck.error });
        return;
      }

      const updated = await updateAddressForUid({
        uid: req.user!.uid,
        addressId,
        address: addressCheck.value,
      });
      if (!updated) {
        res.status(404).json({ error: 'Saved address not found.' });
        return;
      }
      const all = await listAddressesForUid(req.user!.uid);
      res.json({ address: updated, addresses: all });
    } catch (error: unknown) {
      console.error('PUT /api/addresses/:id failed:', error);
      res.status(500).json({ error: 'Unable to update address.' });
    }
  }
);

app.patch(
  '/api/addresses/:id/default',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const addressId = Number(req.params['id']);
      if (!Number.isInteger(addressId) || addressId <= 0) {
        res.status(400).json({ error: 'Invalid address identifier.' });
        return;
      }

      const updatedList = await setDefaultAddressForUid(req.user!.uid, addressId);
      if (!updatedList) {
        res.status(404).json({ error: 'Saved address not found.' });
        return;
      }
      res.json({ addresses: updatedList });
    } catch (error: unknown) {
      console.error('PATCH /api/addresses/:id/default failed:', error);
      res.status(500).json({ error: 'Unable to set default address.' });
    }
  }
);

app.delete(
  '/api/addresses/:id',
  writeRateLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const addressId = Number(req.params['id']);
      if (!Number.isInteger(addressId) || addressId <= 0) {
        res.status(400).json({ error: 'Invalid address identifier.' });
        return;
      }

      const deleted = await deleteAddressForUid(req.user!.uid, addressId);
      if (!deleted) {
        res.status(404).json({ error: 'Saved address not found.' });
        return;
      }
      const all = await listAddressesForUid(req.user!.uid);
      res.json({ addresses: all });
    } catch (error: unknown) {
      console.error('DELETE /api/addresses/:id failed:', error);
      res.status(500).json({ error: 'Unable to delete address.' });
    }
  }
);

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/src', (_req: Request, res: Response) => {
      res.status(403).json({ error: 'Forbidden.' });
    });
    app.use(express.static(distDir, { dotfiles: 'deny' }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Forma server running at http://0.0.0.0:${PORT}`);
  });
}

export { app };
export default app;

if (!process.env['VERCEL']) {
  startServer().catch((error) => {
    console.error('Failed to start Forma server:', error);
    process.exit(1);
  });
}
