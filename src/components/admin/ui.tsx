import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/admin/order-status";
import { AdminSkeleton } from "@/components/ui/skeleton";

/** Small shared pieces for admin pages. */

export const dateTime = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

const STATUS_STYLE: Record<OrderStatus, string> = {
  needs_attention: "bg-error text-surface",
  awaiting_prescription: "bg-tint-sand",
  processing: "bg-tint-sky",
  shipped: "bg-tint-lilac",
  delivered: "bg-panel",
  cancelled: "bg-panel text-stone",
  refunded: "bg-panel text-stone",
};

/** Status pill: text label first; colour is only a secondary cue. */
export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}>
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-1">
      <h1 className="font-display text-4xl tracking-tight">{children}</h1>
      {sub && <p className="text-stone">{sub}</p>}
    </div>
  );
}

/** Placeholder while an admin page loads its data. */
export function Loading() {
  return <AdminSkeleton />;
}

export const orderLink = (id: string) => `/admin/orders/${id}`;

export function Card({ title, children, href }: { title: string; children: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-stone">{title}</p>
      <div className="mt-1 text-3xl font-medium">{children}</div>
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl border border-line p-5 hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-ink">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl border border-line p-5">{body}</div>
  );
}
