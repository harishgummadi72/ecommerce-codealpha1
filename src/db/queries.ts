import { randomBytes, randomUUID } from 'node:crypto';
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { addresses, orderItems, orders, products, users } from './schema.ts';
import {
  canChangeOrderAddress,
  computeAuthoritativeOrderTotals,
  formatOrderReference,
  formatTrackingNumber,
  isValidTrackingStage,
  type AddressInput,
  type DeliveryDetailsInput,
  type OrderItemRequest,
  type TrackingStage,
} from '../utils/orders.ts';

import type { ProductCategory, ProductOffer } from '../data/products.ts';

export interface SavedAddressDto {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogProductDto {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  subtitle: string;
  description: string;
  priceCents: number;
  mrpCents: number;
  ratingTenths: number;
  reviewCount: number;
  offerTag: string;
  offers: ProductOffer[];
  highlights: string[];
  deliveryEta: string;
  warranty: string;
  stock: number;
  image: string;
  imageAlt: string;
  materials: string;
  finish: string;
  featured: boolean;
  specs: Array<{ label: string; value: string }>;
}

export interface OrderItemDto {
  id: number;
  productId: string;
  productName: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface OrderDto {
  id: number;
  reference: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  paymentMethod: string;
  status: string;
  trackingNumber: string;
  trackingStage: TrackingStage;
  estimatedDelivery: string;
  emailStatus: 'sent' | 'saved_in_app';
  emailSentAt: string | null;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  createdAt: string;
  items: OrderItemDto[];
}

export class StockConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StockConflictError';
  }
}

export class AuthConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConflictError';
  }
}

const VALID_CATEGORIES = new Set<ProductCategory>([
  'Audio',
  'Turntables & Speakers',
  'Lighting',
  'Keyboards & Mice',
  'Creator Gear',
  'Desk Objects',
]);

const VALID_OFFER_KINDS = new Set<ProductOffer['kind']>([
  'Bank Offer',
  'No-Cost EMI',
  'Bundle',
  'Business',
]);

function parseSpecs(specsJson: string): Array<{ label: string; value: string }> {
  try {
    const parsed = JSON.parse(specsJson);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is { label: string; value: string } =>
          typeof entry?.label === 'string' && typeof entry?.value === 'string'
      )
      .slice(0, 12);
  } catch {
    return [];
  }
}

function parseOffers(offersJson: string): ProductOffer[] {
  try {
    const parsed = JSON.parse(offersJson);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is ProductOffer =>
          VALID_OFFER_KINDS.has(entry?.kind) &&
          typeof entry?.title === 'string' &&
          typeof entry?.detail === 'string'
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

function parseHighlights(highlightsJson: string): string[] {
  try {
    const parsed = JSON.parse(highlightsJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === 'string').slice(0, 8);
  } catch {
    return [];
  }
}

function computeDiscountPct(pricePaise: number, mrpPaise: number): number {
  if (mrpPaise <= pricePaise || mrpPaise <= 0) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

function mapProductRow(row: typeof products.$inferSelect): CatalogProductDto {
  const category: ProductCategory = VALID_CATEGORIES.has(row.category as ProductCategory)
    ? (row.category as ProductCategory)
    : 'Desk Objects';
  return {
    id: row.id,
    name: row.name,
    brand: row.brand || 'Forma',
    category,
    subtitle: row.subtitle,
    description: row.description,
    priceCents: row.pricePaise,
    mrpCents: row.mrpPaise > row.pricePaise ? row.mrpPaise : 0,
    ratingTenths: row.ratingTenths,
    reviewCount: row.reviewCount,
    offerTag: row.offerTag,
    offers: parseOffers(row.offersJson),
    highlights: parseHighlights(row.highlightsJson),
    deliveryEta: row.deliveryEta,
    warranty: row.warranty,
    stock: row.stock,
    image: row.image,
    imageAlt: row.imageAlt,
    materials: row.materials,
    finish: row.finish,
    featured: row.featured,
    specs: parseSpecs(row.specsJson),
  };
}

export async function listProducts(filters?: {
  category?: string;
  query?: string;
  sort?: string;
}): Promise<CatalogProductDto[]> {
  try {
    const rows = await db.select().from(products);
    let mapped = rows.map(mapProductRow);

    const cat = filters?.category?.trim();
    if (cat && cat !== 'All') {
      mapped = mapped.filter((item) => item.category === cat);
    }

    const q = filters?.query?.trim().toLowerCase();
    if (q) {
      mapped = mapped.filter((item) =>
        [
          item.name,
          item.brand,
          item.category,
          item.subtitle,
          item.description,
          item.materials,
          item.finish,
          item.offerTag,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }

    const sort = filters?.sort?.trim();
    if (sort === 'price-asc') {
      mapped.sort((a, b) => a.priceCents - b.priceCents);
    } else if (sort === 'price-desc') {
      mapped.sort((a, b) => b.priceCents - a.priceCents);
    } else if (sort === 'top-rated') {
      mapped.sort(
        (a, b) => b.ratingTenths - a.ratingTenths || b.reviewCount - a.reviewCount
      );
    } else if (sort === 'discount-desc') {
      mapped.sort(
        (a, b) =>
          computeDiscountPct(b.priceCents, b.mrpCents) -
          computeDiscountPct(a.priceCents, a.mrpCents)
      );
    } else {
      mapped.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount
      );
    }

    return mapped;
  } catch (error) {
    console.error('Database listProducts failed:', error);
    throw new Error('Unable to load products right now. Please try again.', {
      cause: error,
    });
  }
}

export async function getProductById(
  id: string
): Promise<CatalogProductDto | null> {
  try {
    const rows = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    return rows[0] ? mapProductRow(rows[0]) : null;
  } catch (error) {
    console.error('Database getProductById failed:', error);
    throw new Error('Unable to load product details right now.', {
      cause: error,
    });
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName = ''
) {
  try {
    const [user] = await db
      .insert(users)
      .values({ uid, email, displayName })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName },
      })
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        authProvider: users.authProvider,
        marketingOptIn: users.marketingOptIn,
        ageConfirmedAt: users.ageConfirmedAt,
        privacyAcceptedAt: users.privacyAcceptedAt,
        unsubscribedAt: users.unsubscribedAt,
        createdAt: users.createdAt,
      });
    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to sync your account right now. Please try again.', {
      cause: error,
    });
  }
}

export async function findAuthUserByEmail(email: string) {
  try {
    const normalized = email.trim().toLowerCase();
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        passwordHash: users.passwordHash,
        authProvider: users.authProvider,
        marketingOptIn: users.marketingOptIn,
        ageConfirmedAt: users.ageConfirmedAt,
        privacyAcceptedAt: users.privacyAcceptedAt,
        unsubscribedAt: users.unsubscribedAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(sql`lower(${users.email}) = ${normalized}`)
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database findAuthUserByEmail failed:', error);
    throw new Error('Unable to look up your account right now. Please try again.', {
      cause: error,
    });
  }
}

export async function registerPasswordUser(params: {
  displayName: string;
  email: string;
  passwordHash: string;
  marketingOptIn?: boolean;
  ageConfirmedAt?: Date;
  privacyAcceptedAt?: Date;
}) {
  try {
    const normalizedEmail = params.email.trim().toLowerCase();
    const existing = await findAuthUserByEmail(normalizedEmail);
    if (existing) {
      if (existing.authProvider === 'google' && !existing.passwordHash) {
        throw new AuthConflictError(
          'This email is already linked to Google Sign-In. Please click Continue with Google.'
        );
      }
      throw new AuthConflictError(
        'An account with this email already exists. Try signing in instead.'
      );
    }

    const uid = `email_${randomUUID()}`;
    const now = new Date();
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: params.displayName.trim(),
        passwordHash: params.passwordHash,
        authProvider: 'password',
        marketingOptIn: Boolean(params.marketingOptIn),
        ageConfirmedAt: params.ageConfirmedAt ?? now,
        privacyAcceptedAt: params.privacyAcceptedAt ?? now,
      })
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        authProvider: users.authProvider,
        marketingOptIn: users.marketingOptIn,
        ageConfirmedAt: users.ageConfirmedAt,
        privacyAcceptedAt: users.privacyAcceptedAt,
        unsubscribedAt: users.unsubscribedAt,
        createdAt: users.createdAt,
      });

    return created;
  } catch (error) {
    if (error instanceof AuthConflictError) {
      throw error;
    }
    console.error('Database registerPasswordUser failed:', error);
    throw new Error('Unable to create your account right now. Please try again.', {
      cause: error,
    });
  }
}

export async function updateUserPreferencesByUid(
  uid: string,
  preferences: { marketingOptIn: boolean }
) {
  const [updated] = await db
    .update(users)
    .set({
      marketingOptIn: preferences.marketingOptIn,
      unsubscribedAt: preferences.marketingOptIn ? null : new Date(),
    })
    .where(eq(users.uid, uid))
    .returning({
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      authProvider: users.authProvider,
      marketingOptIn: users.marketingOptIn,
      ageConfirmedAt: users.ageConfirmedAt,
      privacyAcceptedAt: users.privacyAcceptedAt,
      unsubscribedAt: users.unsubscribedAt,
      createdAt: users.createdAt,
    });
  return updated ?? null;
}

export async function unsubscribeUserByEmail(email: string): Promise<number> {
  const normalized = email.trim().toLowerCase();
  const updated = await db
    .update(users)
    .set({
      marketingOptIn: false,
      unsubscribedAt: new Date(),
    })
    .where(sql`lower(${users.email}) = ${normalized}`)
    .returning({ id: users.id });
  return updated.length;
}

export async function exportUserDataForUid(uid: string) {
  const [userRow] = await db
    .select({
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      authProvider: users.authProvider,
      marketingOptIn: users.marketingOptIn,
      ageConfirmedAt: users.ageConfirmedAt,
      privacyAcceptedAt: users.privacyAcceptedAt,
      unsubscribedAt: users.unsubscribedAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);

  if (!userRow) return null;

  const [savedAddresses, userOrders] = await Promise.all([
    listAddressesForUid(uid),
    listOrdersForFirebaseUid(uid),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    account: {
      uid: userRow.uid,
      email: userRow.email,
      displayName: userRow.displayName,
      authProvider: userRow.authProvider,
      marketingOptIn: userRow.marketingOptIn,
      ageConfirmedAt: userRow.ageConfirmedAt?.toISOString() ?? null,
      privacyAcceptedAt: userRow.privacyAcceptedAt?.toISOString() ?? null,
      unsubscribedAt: userRow.unsubscribedAt?.toISOString() ?? null,
      createdAt: userRow.createdAt.toISOString(),
    },
    addresses: savedAddresses,
    orders: userOrders,
  };
}

export async function deleteAccountForUid(uid: string): Promise<boolean> {
  const deleted = await db
    .delete(users)
    .where(eq(users.uid, uid))
    .returning({ id: users.id });
  return deleted.length > 0;
}

function mapAddressRow(row: typeof addresses.$inferSelect): SavedAddressDto {
  return {
    id: row.id,
    label: row.label,
    fullName: row.fullName,
    phone: row.phone,
    addressLine1: row.addressLine1,
    city: row.city,
    state: row.state,
    postalCode: row.postalCode,
    isDefault: row.isDefault,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function normalizeTrackingStage(stage: string): TrackingStage {
  return isValidTrackingStage(stage) ? stage : 'confirmed';
}

export async function listOrdersForFirebaseUid(
  uid: string
): Promise<OrderDto[]> {
  try {
    const orderRows = await db
      .select({
        id: orders.id,
        reference: orders.reference,
        customerName: orders.customerName,
        customerEmail: orders.customerEmail,
        phone: orders.phone,
        addressLine1: orders.addressLine1,
        city: orders.city,
        state: orders.state,
        postalCode: orders.postalCode,
        paymentMethod: orders.paymentMethod,
        status: orders.status,
        trackingNumber: orders.trackingNumber,
        trackingStage: orders.trackingStage,
        estimatedDelivery: orders.estimatedDelivery,
        emailStatus: orders.emailStatus,
        emailSentAt: orders.emailSentAt,
        subtotalPaise: orders.subtotalPaise,
        shippingPaise: orders.shippingPaise,
        totalPaise: orders.totalPaise,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(orders.createdAt));

    if (orderRows.length === 0) {
      return [];
    }

    const orderIds = orderRows.map((o) => o.id);
    const itemRows = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemsByOrder = new Map<number, OrderItemDto[]>();
    for (const item of itemRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        unitPricePaise: item.unitPricePaise,
        quantity: item.quantity,
        lineTotalPaise: item.lineTotalPaise,
      });
      itemsByOrder.set(item.orderId, list);
    }

    return orderRows.map((order) => ({
      id: order.id,
      reference: order.reference,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      phone: order.phone,
      addressLine1: order.addressLine1,
      city: order.city,
      state: order.state,
      postalCode: order.postalCode,
      paymentMethod: order.paymentMethod,
      status: order.status,
      trackingNumber:
        order.trackingNumber || formatTrackingNumber(String(order.id).padStart(6, '0')),
      trackingStage: normalizeTrackingStage(order.trackingStage),
      estimatedDelivery: order.estimatedDelivery || 'Arriving in 2–3 days',
      emailStatus: order.emailStatus === 'sent' ? 'sent' : 'saved_in_app',
      emailSentAt: order.emailSentAt ? order.emailSentAt.toISOString() : null,
      subtotalPaise: order.subtotalPaise,
      shippingPaise: order.shippingPaise,
      totalPaise: order.totalPaise,
      createdAt: order.createdAt.toISOString(),
      items: itemsByOrder.get(order.id) ?? [],
    }));
  } catch (error) {
    console.error('Database listOrdersForFirebaseUid failed:', error);
    throw new Error('Unable to load order history right now. Please try again.', {
      cause: error,
    });
  }
}

export async function getOrderByIdForUid(
  uid: string,
  orderId: number
): Promise<OrderDto | null> {
  const list = await listOrdersForFirebaseUid(uid);
  return list.find((item) => item.id === orderId) ?? null;
}

export async function updateOrderEmailStatus(
  orderId: number,
  status: 'sent' | 'saved_in_app'
): Promise<void> {
  await db
    .update(orders)
    .set({
      emailStatus: status,
      emailSentAt: status === 'sent' ? new Date() : null,
    })
    .where(eq(orders.id, orderId));
}

export class OrderNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderNotFoundError';
  }
}

export class AddressChangeNotAllowedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AddressChangeNotAllowedError';
  }
}

export async function updateOrderAddressForUid(params: {
  uid: string;
  orderId: number;
  address: AddressInput;
}): Promise<OrderDto> {
  const [userRow] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.uid, params.uid))
    .limit(1);

  if (!userRow) {
    throw new OrderNotFoundError('Account not found.');
  }

  const [existing] = await db
    .select({ id: orders.id, trackingStage: orders.trackingStage })
    .from(orders)
    .where(and(eq(orders.id, params.orderId), eq(orders.userId, userRow.id)))
    .limit(1);

  if (!existing) {
    throw new OrderNotFoundError('Order not found for your account.');
  }

  if (!canChangeOrderAddress(existing.trackingStage)) {
    throw new AddressChangeNotAllowedError(
      'This order is already out for delivery or delivered, so its address can no longer be changed.'
    );
  }

  await db
    .update(orders)
    .set({
      customerName: params.address.fullName,
      phone: params.address.phone,
      addressLine1: params.address.addressLine1,
      city: params.address.city,
      state: params.address.state,
      postalCode: params.address.postalCode,
    })
    .where(and(eq(orders.id, params.orderId), eq(orders.userId, userRow.id)));

  const updated = await getOrderByIdForUid(params.uid, params.orderId);
  if (!updated) {
    throw new OrderNotFoundError('Order could not be reloaded.');
  }
  return updated;
}

export async function createOrderTransaction(params: {
  uid: string;
  accountEmail: string;
  accountDisplayName: string;
  delivery: DeliveryDetailsInput;
  requestedItems: OrderItemRequest[];
}): Promise<OrderDto> {
  try {
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          uid: params.uid,
          email: params.accountEmail,
          displayName: params.accountDisplayName,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: params.accountEmail,
            displayName: params.accountDisplayName,
          },
        })
        .returning();

      const productIds = params.requestedItems.map((item) => item.productId);
      const currentProducts = await tx
        .select({
          id: products.id,
          name: products.name,
          pricePaise: products.pricePaise,
          stock: products.stock,
        })
        .from(products)
        .where(inArray(products.id, productIds));

      const totalsResult = computeAuthoritativeOrderTotals(
        params.requestedItems,
        currentProducts
      );
      if (!totalsResult.ok) {
        throw new StockConflictError(totalsResult.error);
      }

      const totals = totalsResult.value;

      // Atomically decrement stock inside transaction to prevent overselling
      for (const line of totals.items) {
        const updated = await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${line.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(products.id, line.productId),
              gte(products.stock, line.quantity)
            )
          )
          .returning({ id: products.id, name: products.name });

        if (updated.length === 0) {
          throw new StockConflictError(
            `${line.productName} just became unavailable in the requested quantity. Please review your bag and try again.`
          );
        }
      }

      const reference = formatOrderReference(
        new Date().getFullYear(),
        randomBytes(3).toString('hex')
      );
      const trackingNumber = formatTrackingNumber(
        randomBytes(4).toString('hex')
      );
      const etaDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      const estimatedDelivery = `Arriving by ${etaDate.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })}`;

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          reference,
          userId: user.id,
          customerName: params.delivery.customerName,
          customerEmail: params.delivery.customerEmail,
          phone: params.delivery.phone,
          addressLine1: params.delivery.addressLine1,
          city: params.delivery.city,
          state: params.delivery.state,
          postalCode: params.delivery.postalCode,
          paymentMethod: params.delivery.paymentMethod,
          status: 'Confirmed',
          trackingNumber,
          trackingStage: 'confirmed',
          estimatedDelivery,
          emailStatus: 'saved_in_app',
          subtotalPaise: totals.subtotalPaise,
          shippingPaise: totals.shippingPaise,
          totalPaise: totals.totalPaise,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          totals.items.map((line) => ({
            orderId: createdOrder.id,
            productId: line.productId,
            productName: line.productName,
            unitPricePaise: line.unitPricePaise,
            quantity: line.quantity,
            lineTotalPaise: line.lineTotalPaise,
          }))
        )
        .returning();

      return {
        id: createdOrder.id,
        reference: createdOrder.reference,
        customerName: createdOrder.customerName,
        customerEmail: createdOrder.customerEmail,
        phone: createdOrder.phone,
        addressLine1: createdOrder.addressLine1,
        city: createdOrder.city,
        state: createdOrder.state,
        postalCode: createdOrder.postalCode,
        paymentMethod: createdOrder.paymentMethod,
        status: createdOrder.status,
        trackingNumber: createdOrder.trackingNumber,
        trackingStage: normalizeTrackingStage(createdOrder.trackingStage),
        estimatedDelivery: createdOrder.estimatedDelivery,
        emailStatus:
          createdOrder.emailStatus === 'sent' ? 'sent' : 'saved_in_app',
        emailSentAt: createdOrder.emailSentAt
          ? createdOrder.emailSentAt.toISOString()
          : null,
        subtotalPaise: createdOrder.subtotalPaise,
        shippingPaise: createdOrder.shippingPaise,
        totalPaise: createdOrder.totalPaise,
        createdAt: createdOrder.createdAt.toISOString(),
        items: insertedItems.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.productName,
          unitPricePaise: item.unitPricePaise,
          quantity: item.quantity,
          lineTotalPaise: item.lineTotalPaise,
        })),
      };
    });
  } catch (error) {
    if (error instanceof StockConflictError) {
      throw error;
    }
    console.error('Database createOrderTransaction failed:', error);
    throw new Error('Could not complete your order right now. Please try again.', {
      cause: error,
    });
  }
}

export async function listAddressesForUid(
  uid: string
): Promise<SavedAddressDto[]> {
  const rows = await db
    .select({ address: addresses })
    .from(addresses)
    .innerJoin(users, eq(addresses.userId, users.id))
    .where(eq(users.uid, uid))
    .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt));

  return rows.map((entry) => mapAddressRow(entry.address));
}

export async function createAddressForUid(params: {
  uid: string;
  accountEmail: string;
  accountDisplayName: string;
  address: AddressInput;
}): Promise<SavedAddressDto> {
  return await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        uid: params.uid,
        email: params.accountEmail,
        displayName: params.accountDisplayName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.accountEmail,
          displayName: params.accountDisplayName,
        },
      })
      .returning();

    const existingRows = await tx
      .select({ id: addresses.id })
      .from(addresses)
      .where(eq(addresses.userId, user.id));

    const shouldBeDefault =
      existingRows.length === 0 || Boolean(params.address.isDefault);

    if (shouldBeDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(addresses.userId, user.id));
    }

    const [created] = await tx
      .insert(addresses)
      .values({
        userId: user.id,
        label: params.address.label,
        fullName: params.address.fullName,
        phone: params.address.phone,
        addressLine1: params.address.addressLine1,
        city: params.address.city,
        state: params.address.state,
        postalCode: params.address.postalCode,
        isDefault: shouldBeDefault,
      })
      .returning();

    return mapAddressRow(created);
  });
}

export async function updateAddressForUid(params: {
  uid: string;
  addressId: number;
  address: AddressInput;
}): Promise<SavedAddressDto | null> {
  return await db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    if (!user) return null;

    if (params.address.isDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(addresses.userId, user.id));
    }

    const [updated] = await tx
      .update(addresses)
      .set({
        label: params.address.label,
        fullName: params.address.fullName,
        phone: params.address.phone,
        addressLine1: params.address.addressLine1,
        city: params.address.city,
        state: params.address.state,
        postalCode: params.address.postalCode,
        isDefault: params.address.isDefault ? true : undefined,
        updatedAt: new Date(),
      })
      .where(
        and(eq(addresses.id, params.addressId), eq(addresses.userId, user.id))
      )
      .returning();

    return updated ? mapAddressRow(updated) : null;
  });
}

export async function setDefaultAddressForUid(
  uid: string,
  addressId: number
): Promise<SavedAddressDto[] | null> {
  return await db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (!user) return null;

    const [target] = await tx
      .select({ id: addresses.id })
      .from(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, user.id)))
      .limit(1);

    if (!target) return null;

    await tx
      .update(addresses)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(eq(addresses.userId, user.id));

    await tx
      .update(addresses)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, user.id)));

    const rows = await tx
      .select()
      .from(addresses)
      .where(eq(addresses.userId, user.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt));

    return rows.map(mapAddressRow);
  });
}

export async function deleteAddressForUid(
  uid: string,
  addressId: number
): Promise<boolean> {
  return await db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (!user) return false;

    const [deleted] = await tx
      .delete(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, user.id)))
      .returning();

    if (!deleted) return false;

    if (deleted.isDefault) {
      const [next] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(eq(addresses.userId, user.id))
        .orderBy(desc(addresses.updatedAt))
        .limit(1);

      if (next) {
        await tx
          .update(addresses)
          .set({ isDefault: true, updatedAt: new Date() })
          .where(eq(addresses.id, next.id));
      }
    }

    return true;
  });
}
