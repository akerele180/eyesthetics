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
 * events (step 4); admin accounts, audit log and prescriptions (step 5);
 * shopper accounts, saved addresses, favourites, synced bags and saved
 * prescriptions (accounts).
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

import type { CartItem, CheckoutLine, DeliveryAddress } from "../lib/commerce/types";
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
    /** The signed-in shopper, if any. Guests check out without an account. */
    customerId: text().references(() => customers.id, { onDelete: "set null" }),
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
    /**
     * The shopper's account. Set at checkout when signed in, or later when they
     * sign in with the (verified) email a guest order used. Null for guests.
     * Set null if the account is deleted: the order itself is a business record.
     */
    customerId: text().references(() => customers.id, { onDelete: "set null" }),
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
  (t) => [
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_customer_created_idx").on(t.customerId, t.createdAt),
    index("orders_email_idx").on(t.email),
  ],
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

// --- Admin accounts (Better Auth) ---------------------------------------------
// Staff only (shoppers have their own tables below). Column sets follow Better Auth
// 1.7 with the passkey plugin (see src/lib/auth.ts, which maps these tables).
// Ids are strings generated by Better Auth. No public sign-up: accounts are
// created by `npm run admin:invite` or by an admin in the Team page.

export const adminUsers = pgTable("admin_users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: text().primaryKey(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
  },
  (t) => [index("admin_sessions_user_idx").on(t.userId)],
);

/** Unused with passkeys only, but part of Better Auth's core schema. */
export const adminAccounts = pgTable(
  "admin_accounts",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_accounts_user_idx").on(t.userId)],
);

export const adminVerifications = pgTable(
  "admin_verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_verifications_identifier_idx").on(t.identifier)],
);

export const adminPasskeys = pgTable(
  "admin_passkeys",
  {
    id: text().primaryKey(),
    name: text(),
    publicKey: text().notNull(),
    userId: text()
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    // Explicit column name: automatic snake_case of "credentialID" is ambiguous.
    credentialID: text("credential_id").notNull(),
    counter: integer().notNull(),
    deviceType: text().notNull(),
    backedUp: boolean().notNull(),
    transports: text(),
    createdAt: timestamp({ withTimezone: true }),
    aaguid: text(),
  },
  (t) => [
    index("admin_passkeys_user_idx").on(t.userId),
    uniqueIndex("admin_passkeys_credential_key").on(t.credentialID),
  ],
);

/** One-time links that let a new admin register their first passkey. Only the token's hash is stored. */
export const adminInvites = pgTable("admin_invites", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text()
    .notNull()
    .references(() => adminUsers.id, { onDelete: "cascade" }),
  tokenHash: text().notNull().unique(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  usedAt: timestamp({ withTimezone: true }),
  /** Admin who created it; null when created from the command line. */
  createdBy: text().references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Who did what. Written for every admin action, including viewing a
 * prescription. Append-only by convention: nothing in the app updates or
 * deletes rows. The actor's email is copied in, so the record survives even
 * if an admin account is later removed.
 */
export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: text().references(() => adminUsers.id, { onDelete: "set null" }),
    actorEmail: text().notNull(),
    /** e.g. "auth.sign_in", "prescription.view", "prescription.approve", "order.status". */
    action: text().notNull(),
    targetType: text(),
    targetId: text(),
    details: jsonb().$type<Record<string, unknown>>(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("admin_audit_target_idx").on(t.targetType, t.targetId),
    index("admin_audit_actor_created_idx").on(t.actorId, t.createdAt),
    index("admin_audit_created_idx").on(t.createdAt),
  ],
);

// --- Shopper accounts (Better Auth, a separate instance from admin) ---------
// Optional: guests can still check out. Sign-in by emailed code, Google or a
// passkey (src/lib/customer-auth.ts). Completely separate tables, cookie and
// endpoint from admin, so a shopper account can never open the admin.

export const customers = pgTable("customers", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const customerSessions = pgTable(
  "customer_sessions",
  {
    id: text().primaryKey(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
  },
  (t) => [index("customer_sessions_user_idx").on(t.userId)],
);

/** One row per sign-in method linked to the account (e.g. Google). */
export const customerAccounts = pgTable(
  "customer_accounts",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("customer_accounts_user_idx").on(t.userId)],
);

/** Short-lived values, e.g. sign-in codes (stored hashed) and OAuth state. */
export const customerVerifications = pgTable(
  "customer_verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("customer_verifications_identifier_idx").on(t.identifier)],
);

export const customerPasskeys = pgTable(
  "customer_passkeys",
  {
    id: text().primaryKey(),
    name: text(),
    publicKey: text().notNull(),
    userId: text()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull(),
    counter: integer().notNull(),
    deviceType: text().notNull(),
    backedUp: boolean().notNull(),
    transports: text(),
    createdAt: timestamp({ withTimezone: true }),
    aaguid: text(),
  },
  (t) => [
    index("customer_passkeys_user_idx").on(t.userId),
    uniqueIndex("customer_passkeys_credential_key").on(t.credentialID),
  ],
);

/** Delivery details a shopper saved, to fill in checkout. */
export const customerAddresses = pgTable(
  "customer_addresses",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerId: text()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    fullName: text().notNull(),
    /** +234XXXXXXXXXX */
    phone: text().notNull(),
    line1: text().notNull(),
    line2: text(),
    city: text().notNull(),
    state: text().notNull(),
    isDefault: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("customer_addresses_customer_idx").on(t.customerId),
    // At most one default address per shopper.
    uniqueIndex("customer_addresses_one_default").on(t.customerId).where(sql`${t.isDefault}`),
  ],
);

/** Frames a shopper hearted. */
export const customerFavourites = pgTable(
  "customer_favourites",
  {
    customerId: text()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("customer_favourites_pk").on(t.customerId, t.productId)],
);

/**
 * A signed-in shopper's bag, so it follows them across devices. Same shape as
 * the browser bag; display prices in it are never trusted (checkout re-prices).
 */
export const customerBags = pgTable("customer_bags", {
  customerId: text()
    .primaryKey()
    .references(() => customers.id, { onDelete: "cascade" }),
  items: jsonb().$type<CartItem[]>().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// --- Newsletter ----------------------------------------------------------------
// Double opt-in: a sign-up is "pending" until the person confirms from the
// email we send. Confirm and unsubscribe links carry an HMAC of the email
// (src/lib/newsletter.ts), so no tokens are stored. Rows are kept after
// unsubscribing as the record of that choice.

export const newsletterStatusEnum = pgEnum("newsletter_status", ["pending", "confirmed", "unsubscribed"]);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid().primaryKey().defaultRandom(),
    email: text().notNull().unique(),
    status: newsletterStatusEnum().notNull().default("pending"),
    /** Where they signed up, e.g. "footer". */
    source: text(),
    /** When they ticked/submitted the sign-up (consent), and when they confirmed it. */
    consentAt: timestamp({ withTimezone: true }).notNull(),
    confirmedAt: timestamp({ withTimezone: true }),
    unsubscribedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("newsletter_status_idx").on(t.status)],
);

// --- Prescriptions: health data, encrypted at rest --------------------------
// The file itself is AES-256-GCM encrypted before it touches storage
// (src/lib/prescriptions/crypto.ts). This table holds only metadata.

/** submitted: waiting for review. approved: used to make lenses. rejected: customer must send another. */
export const prescriptionStatusEnum = pgEnum("prescription_status", ["submitted", "approved", "rejected"]);

export const prescriptions = pgTable(
  "prescriptions",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    status: prescriptionStatusEnum().notNull().default("submitted"),
    /** Where the encrypted file is stored (relative key, never a public path). */
    storageKey: text().notNull().unique(),
    /** Which encryption key encrypted it, for key rotation. */
    keyId: text().notNull(),
    mimeType: text().notNull(),
    sizeBytes: integer().notNull(),
    /** Optional note from the customer, e.g. their PD if it isn't on the prescription. */
    customerNote: text(),
    /** When the customer ticked the consent box. Required to accept the upload. */
    consentAt: timestamp({ withTimezone: true }).notNull(),
    reviewedBy: text().references(() => adminUsers.id, { onDelete: "set null" }),
    reviewedAt: timestamp({ withTimezone: true }),
    /** Shown to the customer when rejected, e.g. "Prescription is older than 2 years". */
    reviewNote: text(),
    /** The shopper who sent it, when signed in. */
    customerId: text().references(() => customers.id, { onDelete: "set null" }),
    /**
     * When the shopper agreed to keep it in their account for future orders (a
     * separate consent from making this order). Null: not saved. Clearing it
     * removes it from the account; the copy for its own order stays with that order.
     */
    savedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("prescriptions_order_idx").on(t.orderId),
    index("prescriptions_customer_saved_idx").on(t.customerId, t.savedAt),
    index("prescriptions_status_created_idx").on(t.status, t.createdAt),
    check("prescriptions_size_range", sql`${t.sizeBytes} > 0 AND ${t.sizeBytes} <= 10485760`),
  ],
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
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  prescriptions: many(prescriptions),
  checkout: one(checkouts, { fields: [orders.checkoutId], references: [checkouts.id] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));

export const prescriptionsRelations = relations(prescriptions, ({ one }) => ({
  order: one(orders, { fields: [prescriptions.orderId], references: [orders.id] }),
  reviewer: one(adminUsers, { fields: [prescriptions.reviewedBy], references: [adminUsers.id] }),
}));

export const adminAuditLogRelations = relations(adminAuditLog, ({ one }) => ({
  actor: one(adminUsers, { fields: [adminAuditLog.actorId], references: [adminUsers.id] }),
}));

export const adminUsersRelations = relations(adminUsers, ({ many }) => ({
  passkeys: many(adminPasskeys),
  sessions: many(adminSessions),
}));

export const adminPasskeysRelations = relations(adminPasskeys, ({ one }) => ({
  user: one(adminUsers, { fields: [adminPasskeys.userId], references: [adminUsers.id] }),
}));

export const adminSessionsRelations = relations(adminSessions, ({ one }) => ({
  user: one(adminUsers, { fields: [adminSessions.userId], references: [adminUsers.id] }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
  addresses: many(customerAddresses),
  favourites: many(customerFavourites),
  passkeys: many(customerPasskeys),
  accounts: many(customerAccounts),
}));

export const customerAddressesRelations = relations(customerAddresses, ({ one }) => ({
  customer: one(customers, { fields: [customerAddresses.customerId], references: [customers.id] }),
}));

export const customerFavouritesRelations = relations(customerFavourites, ({ one }) => ({
  customer: one(customers, { fields: [customerFavourites.customerId], references: [customers.id] }),
  product: one(products, { fields: [customerFavourites.productId], references: [products.id] }),
}));

export const customerPasskeysRelations = relations(customerPasskeys, ({ one }) => ({
  user: one(customers, { fields: [customerPasskeys.userId], references: [customers.id] }),
}));

export const customerAccountsRelations = relations(customerAccounts, ({ one }) => ({
  user: one(customers, { fields: [customerAccounts.userId], references: [customers.id] }),
}));
