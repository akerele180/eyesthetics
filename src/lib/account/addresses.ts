/** Saved delivery details. Every function takes the signed-in shopper's id; none trusts ids from the browser alone. Server only. */

import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { customerAddresses } from "@/db/schema";
import { isNigerianState } from "@/lib/commerce/delivery";
import { normalisePhone } from "@/lib/commerce/phone";

export type AddressInput = { fullName: string; phone: string; line1: string; line2?: string; city: string; state: string };
export type AddressField = keyof AddressInput;

const MAX_ADDRESSES = 10;

/** Checks and tidies an address. Returns field errors, or the clean value with the phone as +234... */
export function validateAddress(raw: Record<AddressField, string>) {
  const v = Object.fromEntries(Object.entries(raw).map(([k, x]) => [k, String(x ?? "").trim()])) as Record<AddressField, string>;
  const errors: Partial<Record<AddressField, string>> = {};
  const phone = normalisePhone(v.phone);
  if (v.fullName.length < 2 || v.fullName.length > 120) errors.fullName = "Enter the name of the person receiving the order.";
  if (!phone) errors.phone = "Enter a Nigerian mobile number, e.g. 0803 123 4567.";
  if (v.line1.length < 4 || v.line1.length > 200) errors.line1 = "Enter a street address.";
  if (v.line2.length > 200) errors.line2 = "Keep this under 200 characters.";
  if (v.city.length < 2 || v.city.length > 80) errors.city = "Enter a town or city.";
  if (!isNigerianState(v.state)) errors.state = "Choose a state.";
  if (Object.keys(errors).length) return { errors } as const;
  return { value: { ...v, phone: phone!, line2: v.line2 || undefined } } as const;
}

export function listAddresses(customerId: string) {
  return db.query.customerAddresses.findMany({
    where: eq(customerAddresses.customerId, customerId),
    orderBy: [desc(customerAddresses.isDefault), asc(customerAddresses.createdAt)],
  });
}

export async function defaultAddress(customerId: string) {
  const [first] = await listAddresses(customerId);
  return first ?? null;
}

export async function addAddress(customerId: string, a: AddressInput, makeDefault = false) {
  return db.transaction(async (trx) => {
    const existing = await trx.query.customerAddresses.findMany({ where: eq(customerAddresses.customerId, customerId) });
    if (existing.length >= MAX_ADDRESSES) throw new Error(`You can save up to ${MAX_ADDRESSES} addresses.`);
    const isDefault = makeDefault || existing.length === 0;
    if (isDefault) await trx.update(customerAddresses).set({ isDefault: false }).where(eq(customerAddresses.customerId, customerId));
    const [row] = await trx
      .insert(customerAddresses)
      .values({ customerId, ...a, line2: a.line2 ?? null, isDefault })
      .returning();
    return row;
  });
}

export async function updateAddress(customerId: string, id: string, a: AddressInput) {
  const rows = await db
    .update(customerAddresses)
    .set({ ...a, line2: a.line2 ?? null })
    .where(and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, customerId)))
    .returning({ id: customerAddresses.id });
  return rows.length > 0;
}

export async function deleteAddress(customerId: string, id: string) {
  await db.transaction(async (trx) => {
    const [gone] = await trx
      .delete(customerAddresses)
      .where(and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, customerId)))
      .returning();
    if (!gone?.isDefault) return;
    // Promote the oldest remaining address so there's always a default.
    const next = await trx.query.customerAddresses.findFirst({
      where: eq(customerAddresses.customerId, customerId),
      orderBy: asc(customerAddresses.createdAt),
    });
    if (next) await trx.update(customerAddresses).set({ isDefault: true }).where(eq(customerAddresses.id, next.id));
  });
}

export async function setDefaultAddress(customerId: string, id: string) {
  await db.transaction(async (trx) => {
    const owned = await trx.query.customerAddresses.findFirst({
      where: and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, customerId)),
    });
    if (!owned) return;
    await trx.update(customerAddresses).set({ isDefault: false }).where(eq(customerAddresses.customerId, customerId));
    await trx.update(customerAddresses).set({ isDefault: true }).where(eq(customerAddresses.id, id));
  });
}

/** From checkout's "save these details": skip if the same address is already saved. */
export async function saveAddressFromCheckout(customerId: string, a: AddressInput) {
  const same = (await listAddresses(customerId)).some(
    (x) =>
      x.fullName === a.fullName && x.phone === a.phone && x.line1 === a.line1 && (x.line2 ?? "") === (a.line2 ?? "") && x.city === a.city && x.state === a.state,
  );
  if (same) return;
  try {
    await addAddress(customerId, { ...a, line2: a.line2 || undefined });
  } catch {
    // Address book full: checkout carries on without saving.
  }
}
