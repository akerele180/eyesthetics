"use server";

/**
 * Admin actions. Each one checks the session itself (assertAdmin) and writes
 * the audit log in the same transaction as the change, so a change can't
 * happen without its record.
 */

import { randomBytes } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { adminAuditLog, adminUsers, orders, prescriptions } from "@/db/schema";
import { requestMeta } from "@/lib/admin/audit";
import { createInvite } from "@/lib/admin/invites";
import { assertAdmin } from "@/lib/admin/session";
import { ORDER_TRANSITIONS, type OrderStatus } from "@/lib/admin/order-status";
import { auth } from "@/lib/auth";

export type ActionState = { error?: string; ok?: string; inviteLink?: string };

async function audit(
  tx: Pick<typeof db, "insert">,
  actor: { id: string; email: string },
  action: string,
  target: { type: string; id: string },
  details?: Record<string, unknown>,
) {
  const meta = await requestMeta();
  await tx.insert(adminAuditLog).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action,
    targetType: target.type,
    targetId: target.id,
    details: details ?? null,
    ...meta,
  });
}

export async function approvePrescription(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { actor } = await assertAdmin();
  const id = String(form.get("prescriptionId") ?? "");
  const result = await db.transaction(async (tx) => {
    const [rx] = await tx
      .update(prescriptions)
      .set({ status: "approved", reviewedBy: actor.id, reviewedAt: new Date(), reviewNote: null })
      .where(and(eq(prescriptions.id, id), eq(prescriptions.status, "submitted")))
      .returning({ id: prescriptions.id, orderId: prescriptions.orderId });
    if (!rx) return { error: "Already reviewed by someone else. Refresh to see the latest." };
    // A prescription is all a waiting order needs: move it on to production.
    const [moved] = await tx
      .update(orders)
      .set({ status: "processing" })
      .where(and(eq(orders.id, rx.orderId), eq(orders.status, "awaiting_prescription")))
      .returning({ id: orders.id });
    await audit(tx, actor, "prescription.approve", { type: "prescription", id: rx.id }, { orderId: rx.orderId });
    if (moved) {
      await audit(tx, actor, "order.status", { type: "order", id: rx.orderId }, {
        from: "awaiting_prescription",
        to: "processing",
        reason: "prescription approved",
      });
    }
    return { orderId: rx.orderId };
  });
  if ("error" in result) return { error: result.error };
  revalidatePath(`/admin/orders/${result.orderId}`);
  return { ok: "Prescription approved. The order is now processing." };
}

export async function rejectPrescription(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { actor } = await assertAdmin();
  const id = String(form.get("prescriptionId") ?? "");
  const note = String(form.get("note") ?? "").trim();
  if (note.length < 5) return { error: "Tell the customer why, so they know what to send instead." };
  if (note.length > 500) return { error: "Keep the reason under 500 characters." };
  const result = await db.transaction(async (tx) => {
    const [rx] = await tx
      .update(prescriptions)
      .set({ status: "rejected", reviewedBy: actor.id, reviewedAt: new Date(), reviewNote: note })
      .where(and(eq(prescriptions.id, id), eq(prescriptions.status, "submitted")))
      .returning({ id: prescriptions.id, orderId: prescriptions.orderId });
    if (!rx) return { error: "Already reviewed by someone else. Refresh to see the latest." };
    await audit(tx, actor, "prescription.reject", { type: "prescription", id: rx.id }, { orderId: rx.orderId, note });
    return { orderId: rx.orderId };
  });
  if ("error" in result) return { error: result.error };
  revalidatePath(`/admin/orders/${result.orderId}`);
  return { ok: "Marked as not usable. The customer sees your reason on their order page and can send another." };
}

export async function setOrderStatus(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { actor } = await assertAdmin();
  const orderId = String(form.get("orderId") ?? "");
  const to = String(form.get("status") ?? "") as OrderStatus;
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const result = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) return { error: "Order not found." };
    if (!ORDER_TRANSITIONS[order.status].includes(to)) {
      return { error: `An order that is ${order.status.replace("_", " ")} can't move to ${to.replace("_", " ")}.` };
    }
    await tx.update(orders).set({ status: to }).where(eq(orders.id, order.id));
    await audit(tx, actor, "order.status", { type: "order", id: order.id }, { from: order.status, to, note: note || undefined });
    return {};
  });
  if ("error" in result) return { error: result.error };
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: "Status updated." };
}

export async function inviteAdmin(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { actor } = await assertAdmin();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (name.length < 2) return { error: "Enter their name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "Enter a valid email address." };

  let user = await db.query.adminUsers.findFirst({ where: eq(adminUsers.email, email) });
  if (!user) {
    [user] = await db.insert(adminUsers).values({ id: randomBytes(16).toString("hex"), name, email }).returning();
  }
  const token = await createInvite(user.id, actor.id);
  await audit(db, actor, "admin.invite_created", { type: "admin", id: user.id }, { email });

  const h = await headers();
  const base = (process.env.BETTER_AUTH_URL ?? `https://${h.get("host")}`).replace(/\/$/, "");
  return {
    ok: `Invite created for ${name}. Send them this link privately; it works once and expires in 24 hours.`,
    inviteLink: `${base}/admin/setup?token=${token}`,
  };
}

export async function signOut() {
  const admin = await assertAdmin().catch(() => null);
  if (admin) {
    await audit(db, admin.actor, "auth.sign_out", { type: "admin", id: admin.actor.id });
    await auth.api.signOut({ headers: await headers() });
  }
  redirect("/admin/sign-in");
}
