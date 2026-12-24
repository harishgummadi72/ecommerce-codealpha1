import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').notNull().default('google'),
  marketingOptIn: boolean('marketing_opt_in').notNull().default(false),
  ageConfirmedAt: timestamp('age_confirmed_at'),
  privacyAcceptedAt: timestamp('privacy_accepted_at'),
  unsubscribedAt: timestamp('unsubscribed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  subtitle: text('subtitle').notNull(),
  description: text('description').notNull(),
  pricePaise: integer('price_paise').notNull(),
  mrpPaise: integer('mrp_paise').notNull().default(0),
  brand: text('brand').notNull().default('Forma'),
  ratingTenths: integer('rating_tenths').notNull().default(47),
  reviewCount: integer('review_count').notNull().default(120),
  offerTag: text('offer_tag').notNull().default(''),
  offersJson: text('offers_json').notNull().default('[]'),
  highlightsJson: text('highlights_json').notNull().default('[]'),
  deliveryEta: text('delivery_eta').notNull().default('Free delivery in 2–3 days'),
  warranty: text('warranty').notNull().default('1-year official India warranty'),
  stock: integer('stock').notNull().default(0),
  image: text('image').notNull(),
  imageAlt: text('image_alt').notNull(),
  materials: text('materials').notNull(),
  finish: text('finish').notNull(),
  featured: boolean('featured').notNull().default(false),
  specsJson: text('specs_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  label: text('label').notNull().default('Home'),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  addressLine1: text('address_line1').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  postalCode: text('postal_code').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  reference: text('reference').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  phone: text('phone').notNull(),
  addressLine1: text('address_line1').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  postalCode: text('postal_code').notNull(),
  paymentMethod: text('payment_method').notNull(),
  status: text('status').notNull().default('Confirmed'),
  trackingNumber: text('tracking_number').notNull().default(''),
  trackingStage: text('tracking_stage').notNull().default('confirmed'),
  estimatedDelivery: text('estimated_delivery').notNull().default('Arriving in 2–3 days'),
  emailStatus: text('email_status').notNull().default('saved_in_app'),
  emailSentAt: timestamp('email_sent_at'),
  subtotalPaise: integer('subtotal_paise').notNull(),
  shippingPaise: integer('shipping_paise').notNull(),
  totalPaise: integer('total_paise').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: text('product_id')
    .references(() => products.id)
    .notNull(),
  productName: text('product_name').notNull(),
  unitPricePaise: integer('unit_price_paise').notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalPaise: integer('line_total_paise').notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  addresses: many(addresses),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, {
    fields: [addresses.userId],
    references: [users.id],
  }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  orderItems: many(orderItems),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
