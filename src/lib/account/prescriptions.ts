/**
 * Prescriptions saved to a shopper's account. Server only.
 *
 * - Saving is a separate, explicit consent (savedAt) from sending one for an order.
 * - Shoppers see only metadata (date, file type, review result). Nobody but
 *   signed-in admins can open the file, and those views are audit-logged.
 * - Reusing one makes a NEW encrypted copy for the new order (decrypted and
 *   re-encrypted in memory; plaintext never touches disk). Each order keeps its
 *   own record, so removing a saved one doesn't break past orders.
 */

import "server-only";

import { and, count, desc, eq, isNotNull, ne } from "drizzle-orm";

import { db } from "@/db";
import { orders, prescriptions } from "@/db/schema";
import { decrypt, encrypt } from "@/lib/prescriptions/crypto";
import { getEncrypted, putEncrypted } from "@/lib/prescriptions/storage";

const MAX_FILES_PER_ORDER = 6;

export function listSavedPrescriptions(customerId: string) {
  return db.query.prescriptions.findMany({
    where: and(eq(prescriptions.customerId, customerId), isNotNull(prescriptions.savedAt)),
    orderBy: desc(prescriptions.createdAt),
    columns: { id: true, status: true, mimeType: true, createdAt: true, savedAt: true, reviewNote: true },
    with: { order: { columns: { number: true } } },
  });
}

/** Saved ones that can be sent for a new order (not rejected). */
export function reusablePrescriptions(customerId: string) {
  return db.query.prescriptions.findMany({
    where: and(eq(prescriptions.customerId, customerId), isNotNull(prescriptions.savedAt), ne(prescriptions.status, "rejected")),
    orderBy: desc(prescriptions.createdAt),
    columns: { id: true, status: true, mimeType: true, createdAt: true },
  });
}

/** Removes it from the account. The copy sent with its own order stays with that order. */
export async function forgetPrescription(customerId: string, id: string) {
  await db
    .update(prescriptions)
    .set({ savedAt: null })
    .where(and(eq(prescriptions.id, id), eq(prescriptions.customerId, customerId)));
}

export class ReuseError extends Error {}

/** Sends a saved prescription with one of the shopper's own orders that is waiting for one. */
export async function reusePrescription(customerId: string, savedId: string, orderReference: string) {
  const order = await db.query.orders.findFirst({ where: eq(orders.reference, orderReference) });
  if (!order || order.customerId !== customerId || !order.prescriptionRequired) throw new ReuseError("We couldn't find that order in your account.");
  if (order.status !== "awaiting_prescription") throw new ReuseError("This order isn't waiting for a prescription any more.");

  const saved = await db.query.prescriptions.findFirst({
    where: and(eq(prescriptions.id, savedId), eq(prescriptions.customerId, customerId), isNotNull(prescriptions.savedAt)),
  });
  if (!saved || saved.status === "rejected") throw new ReuseError("That saved prescription can't be used. Please send a new one.");

  const [{ n }] = await db.select({ n: count() }).from(prescriptions).where(eq(prescriptions.orderId, order.id));
  if (n >= MAX_FILES_PER_ORDER) throw new ReuseError("That's the most files one order can take. Please contact us.");

  const plain = decrypt(await getEncrypted(saved.storageKey), saved.keyId);
  const { keyId, data } = encrypt(plain);
  plain.fill(0);
  const storageKey = await putEncrypted(data);

  await db.insert(prescriptions).values({
    orderId: order.id,
    customerId,
    storageKey,
    keyId,
    mimeType: saved.mimeType,
    sizeBytes: saved.sizeBytes,
    customerNote: saved.customerNote,
    consentAt: new Date(),
  });
}
