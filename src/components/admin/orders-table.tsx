import Link from "@/components/ui/link";

import type { orders } from "@/db/schema";
import { orderNumberLabel } from "@/lib/commerce/order-email";
import { formatNaira } from "@/lib/money";

import { StatusPill, dateTime, orderLink } from "./ui";

export function OrdersTable({ rows }: { rows: (typeof orders.$inferSelect)[] }) {
  if (rows.length === 0) return <p className="mt-3 text-stone">No orders yet.</p>;
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-panel">
          <tr>
            <th scope="col" className="p-3 font-medium">Order</th>
            <th scope="col" className="p-3 font-medium">Customer</th>
            <th scope="col" className="p-3 font-medium">Status</th>
            <th scope="col" className="p-3 font-medium">Total</th>
            <th scope="col" className="p-3 font-medium">Paid</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((o) => (
            <tr key={o.id}>
              <td className="p-3">
                <Link href={orderLink(o.id)} className="font-medium underline underline-offset-4">
                  {orderNumberLabel(o.number)}
                </Link>
              </td>
              <td className="p-3">{o.address.fullName}<span className="block text-stone">{o.address.state}</span></td>
              <td className="p-3"><StatusPill status={o.status} /></td>
              <td className="p-3">{formatNaira(o.totalKobo)}</td>
              <td className="p-3 text-stone">{dateTime.format(o.paidAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
