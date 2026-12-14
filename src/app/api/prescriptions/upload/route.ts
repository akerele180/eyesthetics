/**
 * Customer prescription upload for a paid order.
 *
 * Access: the order's payment reference (96 random bits, only in the customer's
 * return link and email) is the capability. It allows UPLOADING only; nothing
 * here returns a prescription. Viewing is admin-only and logged.
 *
 * The file is checked by its first bytes, encrypted (AES-256-GCM), then stored.
 * The plaintext never touches disk.
 *
 * Signed-in shoppers uploading for their own order can also tick "save to my
 * account" (a separate consent), which lets them reuse it on later orders.
 */

import { and, count, eq } from "drizzle-orm";

import { db } from "@/db";
import { orders, prescriptions } from "@/db/schema";
import { getCustomer } from "@/lib/account/session";
import { encrypt } from "@/lib/prescriptions/crypto";
import { MAX_PRESCRIPTION_BYTES, sniffType } from "@/lib/prescriptions/files";
import { putEncrypted } from "@/lib/prescriptions/storage";

const MAX_FILES_PER_ORDER = 6;

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Same-origin only (server actions get this check built in; route handlers don't).
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return fail(403, "Upload from the Eyesthetics site.");

  const length = Number(request.headers.get("content-length") ?? NaN);
  if (!Number.isFinite(length) || length > MAX_PRESCRIPTION_BYTES + 64 * 1024) {
    return fail(413, "That file is too large. The limit is 10 MB.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "The upload didn't come through. Please try again.");
  }
  const reference = String(form.get("reference") ?? "");
  const file = form.get("file");
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  if (form.get("consent") !== "yes") {
    return fail(400, "Please confirm you agree to us storing your prescription to make your lenses.");
  }
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a photo or PDF of your prescription.");
  if (file.size > MAX_PRESCRIPTION_BYTES) return fail(413, "That file is too large. The limit is 10 MB.");

  if (!/^eye-[0-9a-f]{24}$/.test(reference)) return fail(404, "We couldn't find that order.");
  const order = await db.query.orders.findFirst({ where: eq(orders.reference, reference) });
  if (!order || !order.prescriptionRequired) return fail(404, "We couldn't find that order.");
  if (order.status !== "awaiting_prescription") {
    return fail(409, "This order isn't waiting for a prescription any more.");
  }

  const [{ n }] = await db
    .select({ n: count() })
    .from(prescriptions)
    .where(and(eq(prescriptions.orderId, order.id)));
  if (n >= MAX_FILES_PER_ORDER) return fail(409, "That's the most files one order can take. Please contact us.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = sniffType(bytes);
  if (!mimeType) return fail(415, "Please send a photo (JPG, PNG, HEIC or WebP) or a PDF.");

  const session = await getCustomer();
  const owner = session && order.customerId === session.user.id ? session.user.id : null;
  const save = owner !== null && form.get("save") === "yes";

  const { keyId, data } = encrypt(bytes);
  bytes.fill(0); // don't leave the plaintext lying in memory longer than needed
  const storageKey = await putEncrypted(data);

  await db.insert(prescriptions).values({
    orderId: order.id,
    storageKey,
    keyId,
    mimeType,
    sizeBytes: file.size,
    customerNote: note || null,
    consentAt: new Date(),
    customerId: owner,
    savedAt: save ? new Date() : null,
  });

  return Response.json({ ok: true });
}
