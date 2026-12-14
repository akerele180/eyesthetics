import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { OrderCard } from "@/components/account/order-card";
import { AccountTitle, Empty } from "@/components/account/ui";
import { buttonClass } from "@/components/ui/button";
import { listOrders } from "@/lib/account/orders";
import { requireCustomer } from "@/lib/account/session";
import { AccountSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <Suspense fallback={<AccountSkeleton label="Loading your orders" />}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  const { user } = await requireCustomer("/account/orders");
  const orders = await listOrders(user.id);
  return (
    <div className="flex flex-col gap-8">
      <AccountTitle sub={`Orders placed while signed in, and guest orders that used ${user.email}.`}>Orders</AccountTitle>
      {orders.length === 0 ? (
        <Empty title="No orders yet" action={<Link href="/eyeglasses" className={buttonClass("primary")}>Shop eyeglasses</Link>}>
          Ordered with a different email? Use{" "}
          <Link href="/orders" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
            Find your order
          </Link>{" "}
          with that email and the order number.
        </Empty>
      ) : (
        <div className="flex flex-col gap-5">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      )}
    </div>
  );
}
