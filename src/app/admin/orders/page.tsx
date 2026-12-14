import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { OrdersTable } from "@/components/admin/orders-table";
import { Loading, PageTitle } from "@/components/admin/ui";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { ORDER_STATUS_LABEL, ORDER_STATUS_ORDER, type OrderStatus } from "@/lib/admin/order-status";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<Loading />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = ORDER_STATUS_ORDER.includes(raw as OrderStatus) ? (raw as OrderStatus) : null;
  const rows = await db.query.orders.findMany({
    where: status ? eq(orders.status, status) : undefined,
    orderBy: desc(orders.createdAt),
    limit: 200,
  });

  const chip = (href: string, label: string, on: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={on ? "page" : undefined}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium ${on ? "border-ink bg-ink text-surface" : "border-ink/20 hover:border-ink/50"}`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageTitle>Orders</PageTitle>
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {chip("/admin/orders", "All", !status)}
        {ORDER_STATUS_ORDER.map((s) => chip(`/admin/orders?status=${s}`, ORDER_STATUS_LABEL[s], status === s))}
      </nav>
      <OrdersTable rows={rows} />
    </>
  );
}
