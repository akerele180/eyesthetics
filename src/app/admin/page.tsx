import { count, desc, eq } from "drizzle-orm";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { OrdersTable } from "@/components/admin/orders-table";
import { Card, Loading, PageTitle, dateTime, orderLink } from "@/components/admin/ui";
import { db } from "@/db";
import { orders, prescriptions } from "@/db/schema";
import { requireAdmin } from "@/lib/admin/session";
import { orderNumberLabel } from "@/lib/commerce/order-email";

export default function AdminHome() {
  return (
    <Suspense fallback={<Loading />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const admin = await requireAdmin();
  const byStatus = await db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status);
  const n = (s: string) => byStatus.find((r) => r.status === s)?.n ?? 0;
  const toReview = await db
    .select({ rx: prescriptions, order: orders })
    .from(prescriptions)
    .innerJoin(orders, eq(prescriptions.orderId, orders.id))
    .where(eq(prescriptions.status, "submitted"))
    .orderBy(prescriptions.createdAt);
  const recent = await db.query.orders.findMany({ orderBy: desc(orders.createdAt), limit: 8 });

  return (
    <>
      <PageTitle sub={`Signed in as ${admin.user.name}.`}>Overview</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Prescriptions to check">{toReview.length}</Card>
        <Card title="Needs attention" href="/admin/orders?status=needs_attention">{n("needs_attention")}</Card>
        <Card title="Awaiting prescription" href="/admin/orders?status=awaiting_prescription">{n("awaiting_prescription")}</Card>
        <Card title="To make and ship" href="/admin/orders?status=processing">{n("processing")}</Card>
      </div>

      <section aria-labelledby="review-heading" className="mt-12">
        <h2 id="review-heading" className="font-display text-2xl">Prescriptions to check</h2>
        {toReview.length === 0 ? (
          <p className="mt-3 text-stone">Nothing waiting.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {toReview.map(({ rx, order }) => (
              <li key={rx.id}>
                <Link href={orderLink(order.id)} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-panel focus-visible:outline-2 focus-visible:outline-ink">
                  <span className="font-medium">{orderNumberLabel(order.number)} · {order.address.fullName}</span>
                  <span className="text-sm text-stone">Sent {dateTime.format(rx.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="recent-heading" className="mt-12">
        <div className="flex items-end justify-between">
          <h2 id="recent-heading" className="font-display text-2xl">Latest orders</h2>
          <Link href="/admin/orders" className="text-sm font-medium underline underline-offset-4">All orders</Link>
        </div>
        <OrdersTable rows={recent} />
      </section>
    </>
  );
}
