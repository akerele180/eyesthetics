import { and, desc, eq, inArray, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CustomerLink } from "@/components/admin/copy-link";
import { OrderStatusForm, ReviewPrescription } from "@/components/admin/forms";
import { Loading, StatusPill, dateTime } from "@/components/admin/ui";
import { db } from "@/db";
import { adminAuditLog, orders, prescriptions } from "@/db/schema";
import { ORDER_TRANSITIONS } from "@/lib/admin/order-status";
import { requireAdmin } from "@/lib/admin/session";
import { orderNumberLabel } from "@/lib/commerce/order-email";
import { USAGE_LABEL } from "@/lib/commerce/types";
import { formatNaira } from "@/lib/money";
import { canPreviewInline } from "@/lib/prescriptions/files";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Order params={params} />
    </Suspense>
  );
}

const RX_STATUS = { submitted: "Waiting for review", approved: "Approved", rejected: "Not usable" } as const;

async function Order({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, id),
    with: {
      items: true,
      prescriptions: { orderBy: desc(prescriptions.createdAt), with: { reviewer: { columns: { name: true } } } },
    },
  });
  if (!order) notFound();

  const rxIds = order.prescriptions.map((p) => p.id);
  const history = await db
    .select()
    .from(adminAuditLog)
    .where(
      or(
        and(eq(adminAuditLog.targetType, "order"), eq(adminAuditLog.targetId, order.id)),
        rxIds.length ? and(eq(adminAuditLog.targetType, "prescription"), inArray(adminAuditLog.targetId, rxIds)) : undefined,
      ),
    )
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(100);

  const a = order.address;
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <Link href="/admin/orders" className="w-fit text-sm text-stone underline underline-offset-4">All orders</Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl tracking-tight">{orderNumberLabel(order.number)}</h1>
          <StatusPill status={order.status} />
        </div>
        <p className="text-stone">Paid {dateTime.format(order.paidAt)} by {order.paymentChannel ?? "Paystack"} · Paystack ref {order.reference}</p>
        {order.attentionNote && (
          <p role="alert" className="rounded-xl border-2 border-error p-3 font-medium">{order.attentionNote}</p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="items-h">
            <h2 id="items-h" className="font-display text-2xl">Items</h2>
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 p-4">
                  <span>
                    <span className="font-medium">{i.quantity} × {i.productName}, {i.colourName}</span>
                    <span className="block text-sm text-stone">
                      {[USAGE_LABEL[i.lensUsage], i.lensOptionName ?? "Standard lenses"].join(" · ")} · SKU {i.sku}
                    </span>
                  </span>
                  <span>{formatNaira(i.lineTotalKobo)}</span>
                </li>
              ))}
              <li className="flex justify-between p-4 text-stone"><span>Delivery</span><span>{formatNaira(order.deliveryKobo)}</span></li>
              <li className="flex justify-between p-4 font-medium"><span>Total paid</span><span>{formatNaira(order.totalKobo)}</span></li>
            </ul>
          </section>

          {order.prescriptionRequired && (
            <section aria-labelledby="rx-h">
              <h2 id="rx-h" className="font-display text-2xl">Prescription</h2>
              {order.prescriptions.length === 0 ? (
                <p className="mt-3 text-stone">Not sent yet. The customer can upload it from their order page.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-4">
                  {order.prescriptions.map((p) => (
                    <li key={p.id} className="flex flex-col gap-3 rounded-2xl border border-line p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{RX_STATUS[p.status]}</span>
                        <span className="text-sm text-stone">Sent {dateTime.format(p.createdAt)} · {p.mimeType} · {Math.max(1, Math.round(p.sizeBytes / 1024))} KB</span>
                      </div>
                      {p.customerNote && <p className="text-sm">Customer note: {p.customerNote}</p>}
                      <p className="flex flex-wrap gap-4 text-sm">
                        {canPreviewInline(p.mimeType) && (
                          <a href={`/admin/prescriptions/${p.id}/file`} target="_blank" rel="noopener" className="font-medium underline underline-offset-4">
                            View<span className="sr-only"> prescription (opens in a new tab; logged)</span>
                          </a>
                        )}
                        <a href={`/admin/prescriptions/${p.id}/file?download=1`} className="font-medium underline underline-offset-4">
                          Download<span className="sr-only"> prescription (logged)</span>
                        </a>
                        <span className="text-stone">Every view is recorded in the audit log.</span>
                      </p>
                      {p.status === "submitted" ? (
                        <ReviewPrescription prescriptionId={p.id} />
                      ) : (
                        <p className="text-sm text-stone">
                          {p.status === "approved" ? "Approved" : "Marked not usable"} by {p.reviewer?.name ?? "an admin"}
                          {p.reviewedAt ? ` on ${dateTime.format(p.reviewedAt)}` : ""}
                          {p.reviewNote ? `: “${p.reviewNote}”` : ""}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section aria-labelledby="hist-h">
            <h2 id="hist-h" className="font-display text-2xl">History</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-stone">No admin actions yet.</p>
            ) : (
              <ol className="mt-3 flex flex-col gap-2 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex flex-wrap gap-x-2">
                    <span className="text-stone">{dateTime.format(h.createdAt)}</span>
                    <span className="font-medium">{h.actorEmail}</span>
                    <span>{describe(h.action, h.details)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-8">
          <section aria-labelledby="cust-h" className="rounded-2xl bg-panel p-5">
            <h2 id="cust-h" className="font-display text-xl">Deliver to</h2>
            <address className="mt-2 not-italic">
              {a.fullName}<br />{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{a.city}, {a.state}
            </address>
            <p className="mt-3 text-sm"><a href={`tel:${order.phone}`} className="underline underline-offset-4">{order.phone}</a></p>
            <p className="text-sm"><a href={`mailto:${order.email}`} className="underline underline-offset-4">{order.email}</a></p>
            <div className="mt-4 border-t border-ink/10 pt-4">
              <CustomerLink path={`/checkout/complete?reference=${order.reference}`} />
            </div>
          </section>
          <section aria-labelledby="status-h" className="rounded-2xl border border-line p-5">
            <h2 id="status-h" className="mb-3 font-display text-xl">Status</h2>
            <OrderStatusForm orderId={order.id} allowed={ORDER_TRANSITIONS[order.status]} />
          </section>
        </aside>
      </div>
    </div>
  );
}

function describe(action: string, details: Record<string, unknown> | null) {
  const d = details ?? {};
  switch (action) {
    case "order.status":
      return `moved the order from ${String(d.from).replaceAll("_", " ")} to ${String(d.to).replaceAll("_", " ")}${d.note ? ` (${d.note})` : ""}${d.reason ? ` (${d.reason})` : ""}`;
    case "prescription.view":
      return `${d.download ? "downloaded" : "viewed"} a prescription`;
    case "prescription.approve":
      return "approved a prescription";
    case "prescription.reject":
      return `marked a prescription not usable${d.note ? `: “${d.note}”` : ""}`;
    default:
      return action;
  }
}
