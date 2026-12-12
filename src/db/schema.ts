/**
 * Database schema (Drizzle ORM, PostgreSQL).
 *
 * How this file works, for anyone new to Drizzle:
 * - Each `pgTable(...)` is one table. The object keys are the columns, written
 *   in camelCase here; the database uses snake_case (`priceKobo` becomes
 *   `price_kobo`) because the client and drizzle-kit both use `casing: "snake_case"`.
 * - TypeScript types come from this file: a row of `products` is
 *   `typeof products.$inferSelect`. Rename a column here and every query that
 *   uses it stops compiling.
 * - Changing this file does NOT change the database. Run `npm run db:generate`
 *   to write a SQL migration into `drizzle/`, read it, then `npm run db:migrate`.
 *
 * Scope: catalogue and stock (step 3); delivery, checkouts, orders and payment
 * events (step 4). Prescriptions arrive with step 5 as a new migration.
 */

import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { CheckoutLine, DeliveryAddress } from "../lib/commerce/types";
import type { FrameMaterial } from "../lib/tryon/frames/catalogue";

// --- Enums: Postgres only accepts these exact values -------------------------

export const categoryEnum = pgEnum("category", ["eyeglasses", "sunglasses"]);

export const frameShapeEnum = pgEnum("frame_shape", [
  "rectangle",
  "round",
  "oval",
  "cat-eye",
  "aviator",
  "browline",
]);

export const colourFamilyEnum = pgEnum("colour_family", [
  "black",
  "tortoise",
  "clear",
  "gold",
  "silver",
  "pink",
  "blue",
]);

/** draft: being prepared, not on the site. active: on sale. archived: retired, kept for old orders. */
export const productStatusEnum = pgEnum("product_status", ["draft", "active", "archived"]);

/** Shared columns: when a row was created and last changed. */
const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// --- Products: one frame shape -----------------------------------------------

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** URL name, e.g. "amara" in /eyeglasses/amara. */
    slug: text().notNull(),
    name: text().notNull(),
    category: categoryEnum().notNull(),
    status: productStatusEnum().notNull().default("draft"),
    /** Frame with standard lenses, in kobo (100 kobo = ₦1). Never a float. */
    priceKobo: integer().notNull(),
    summary: text().notNull(),
    description: text().notNull(),
    featured: boolean().notNull().default(false),
    /** Lower comes first in listings. */
    sortOrder: integer().notNull().default(0),

    // Frame geometry in millimetres (drives the drawings and the 3D try-on).
    shape: frameShapeEnum().notNull(),
    lensWidth: smallint().notNull(),
    bridge: smallint().notNull(),
    templeLength: smallint().notNull(),
    lensHeight: smallint().notNull(),
    rimWidth: real().notNull(),
    rimDepth: real().notNull(),
    /** Face-form wrap per lens, degrees. */
    wrap: real().notNull().default(0),

    ...timestamps,
  },
  (t) => [
    // A slug is unique within its category (the URL is /category/slug).
    uniqueIndex("products_category_slug_key").on(t.category, t.slug),
    index("products_status_category_idx").on(t.status, t.category),
    check("products_price_kobo_nonnegative", sql`${t.priceKobo} >= 0`),
    check("products_sizes_positive", sql`${t.lensWidth} > 0 AND ${t.bridge} > 0 AND ${t.templeLength} > 0 AND ${t.lensHeight} > 0`),
  ],
);

// --- Colourways: one colour of a product, the thing you actually stock -------

export const colourways = pgTable(
  "colourways",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Deleting a product deletes its colourways. */
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** URL-safe colour key, e.g. "gloss-black". Unique within the product. */
    slug: text().notNull(),
    name: text().notNull(),
    /** Stock-keeping unit, unique across the shop, e.g. "amara-gloss-black". */
    sku: text().notNull().unique(),
    /** Hex colour for the swatch, e.g. "#161412". */
    swatch: text().notNull(),
    family: colourFamilyEnum().notNull(),
    /**
     * Frame material for the drawings and try-on. JSON because its shape depends
     * on the kind (acetate, tortoise, crystal, metal); `$type` tells TypeScript.
     */
    material: jsonb().$type<FrameMaterial>().notNull(),
    browMaterial: jsonb().$type<FrameMaterial>(),
    /** Sunglasses only: lens tint and opacity. Null means clear lenses. */
    lensTint: text(),
    lensOpacity: real(),
    /** Units on hand. Can't go below zero (enforced by the database). */
    stock: integer().notNull().default(0),
    active: boolean().notNull().default(true),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [
    // Also serves lookups by product_id alone (its first column), so no separate index.
    uniqueIndex("colourways_product_slug_key").on(t.productId, t.slug),
    check("colourways_stock_nonnegative", sql`${t.stock} >= 0`),
    check("colourways_swatch_hex", sql`${t.swatch} ~ '^#[0-9a-fA-F]{6}$'`),
    check(
      "colourways_lens_opacity_range",
      sql`${t.lensOpacity} IS NULL OR (${t.lensOpacity} >= 0 AND ${t.lensOpacity} <= 1)`,
    ),
  ],
);

// --- Lens options: upgrades sold on top of the frame -------------------------

export const lensOptions = pgTable(
  "lens_options",
  {
    /** Stable key used in code and URLs: "photochromic", "blue-light", "computer". */
    id: text().primaryKey(),
    name: text().notNull(),
    shortName: text().notNull(),
    /** Extra over the frame price, kobo. */
    priceKobo: integer().notNull(),
    pitch: text().notNull(),
    /** Illustrated preview on product pages. */
    previewTint: text().notNull(),
    previewOpacity: real().notNull(),
    previewLabel: text().notNull(),
    active: boolean().notNull().default(true),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [check("lens_options_price_kobo_nonnegative", sql`${t.priceKobo} >= 0`)],
);

// --- Delivery zones: flat fees (Lagos, rest of Nigeria) -----------------------

export const deliveryZones = pgTable(
  "delivery_zones",
  {
    /** "lagos" or "rest". Which states belong where lives in src/lib/commerce/delivery.ts. */
    id: text().primaryKey(),
    name: text().notNull(),
    feeKobo: integer().notNull(),
    /** Shown at checkout, e.g. "1 to 3 working days". */
    estimate: text().notNull(),
    ...timestamps,
  },
  (t) => [check("delivery_zones_fee_nonnegative", sql`${t.feeKobo} >= 0`)],
);

// --- Checkouts: a priced bag waiting for payment -----------------------------
// Created when the customer goes to pay. It is NOT an order: only a verified
// Paystack webhook turns a checkout into an order (see src/lib/commerce/fulfil.ts).

/** open: waiting for payment. paid: an order exists. failed: payment didn't match (needs a person). */
export const checkoutStatusEnum = pgEnum("checkout_status", ["open", "paid", "failed"]);

export const checkouts = pgTable(
  "checkouts",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Our Paystack transaction reference. Unguessable; also used on the return page. */
    reference: text().notNull().unique(),
    status: checkoutStatusEnum().notNull().default("open"),
    email: text().notNull(),
    phone: text().notNull(),
    address: jsonb().$type<DeliveryAddress>().notNull(),
    deliveryZoneId: text()
      .notNull()
      .references(() => deliveryZones.id),
    /** What's being bought, priced on the server from the database. */
    lines: jsonb().$type<CheckoutLine[]>().notNull(),
    subtotalKobo: integer().notNull(),
    deliveryKobo: integer().notNull(),
    totalKobo: integer().notNull(),
    ...timestamps,
  },
  (t) => [
    index("checkouts_status_created_idx").on(t.status, t.createdAt),
    check("checkouts_total_matches", sql`${t.totalKobo} = ${t.subtotalKobo} + ${t.deliveryKobo} AND ${t.totalKobo} > 0`),
  ],
);

// --- Orders: created only from a verified payment ----------------------------

export const orderStatusEnum = pgEnum("order_status", [
  /** Paid; waiting for the customer's prescription (step 5). */
  "awaiting_prescription",
  /** Paid and ready to make. */
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  /** Paid, but something needs a person (e.g. sold out between checkout and payment). */
  "needs_attention",
]);

/** Human-friendly order numbers: EYE-1001, EYE-1002, ... */
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 1001 });

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    number: integer()
      .notNull()
      .unique()
      .default(sql`nextval('order_number_seq')`),
    /** One order per checkout: a repeated webhook can't create a second order. */
    checkoutId: uuid()
      .notNull()
      .unique()
      .references(() => checkouts.id),
    reference: text().notNull().unique(),
    status: orderStatusEnum().notNull(),
    /** Why status is needs_attention, for whoever handles it. */
    attentionNote: text(),
    email: text().notNull(),
    phone: text().notNull(),
    address: jsonb().$type<DeliveryAddress>().notNull(),
    deliveryZoneId: text()
      .notNull()
      .references(() => deliveryZones.id),
    subtotalKobo: integer().notNull(),
    deliveryKobo: integer().notNull(),
    totalKobo: integer().notNull(),
    prescriptionRequired: boolean().notNull(),
    /** From Paystack's verify response. */
    paystackTransactionId: text().notNull(),
    paymentChannel: text(),
    paidAt: timestamp({ withTimezone: true }).notNull(),
    confirmationEmailSentAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("orders_status_created_idx").on(t.status, t.createdAt)],
);

export const lensUsageEnum = pgEnum("lens_usage", ["prescription", "non_prescription"]);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** Restrict: a colourway that has been sold can't be deleted (archive it instead). */
    colourwayId: uuid()
      .notNull()
      .references(() => colourways.id, { onDelete: "restrict" }),
    // Snapshots: what the customer saw and paid for, even if the catalogue changes later.
    productName: text().notNull(),
    colourName: text().notNull(),
    sku: text().notNull(),
    lensUsage: lensUsageEnum().notNull(),
    lensOptionId: text().references(() => lensOptions.id),
    lensOptionName: text(),
    unitFrameKobo: integer().notNull(),
    unitLensKobo: integer().notNull(),
    quantity: smallint().notNull(),
    lineTotalKobo: integer().notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
);

// --- Payment events: every webhook we receive, kept for audit and replay ------

export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    provider: text().notNull().default("paystack"),
    event: text().notNull(),
    reference: text(),
    signatureValid: boolean().notNull(),
    payload: jsonb().notNull(),
    /** What we did with it: "order_created", "duplicate", "ignored", "amount_mismatch", "error", ... */
    outcome: text(),
    error: text(),
    receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payment_events_reference_idx").on(t.reference)],
);

// --- Relations: let queries load a product with its colourways in one call ---
// (These don't create anything in the database; foreign keys above do that.)

export const productsRelations = relations(products, ({ many }) => ({
  colourways: many(colourways),
}));

export const colourwaysRelations = relations(colourways, ({ one }) => ({
  product: one(products, { fields: [colourways.productId], references: [products.id] }),
}));

export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  checkout: one(checkouts, { fields: [orders.checkoutId], references: [checkouts.id] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
