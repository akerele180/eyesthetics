import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { OrderCard } from "@/components/account/order-card";
import { AccountTitle, Empty } from "@/components/account/ui";
import { ProductCard } from "@/components/catalogue/product-card";
import { buttonClass } from "@/components/ui/button";
import { IconArrowRight, IconDocument, IconHeart, IconMapPin } from "@/components/ui/icons";
import { listAddresses } from "@/lib/account/addresses";
import { getBag } from "@/lib/account/bag";
import { listFavouriteKeys } from "@/lib/account/favourites";
import { listOrders } from "@/lib/account/orders";
import { listSavedPrescriptions } from "@/lib/account/prescriptions";
import { requireCustomer } from "@/lib/account/session";
import { suggestionsFor } from "@/lib/account/suggestions";
import { AccountSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Overview" };

export default function AccountHome() {
  return (
    <Suspense fallback={<AccountSkeleton label="Loading your account" />}>
      <Overview />
    </Suspense>
  );
}

const TONES = ["lilac", "peach", "sky", "sand"] as const;

async function Overview() {
  const { user } = await requireCustomer("/account");
  const [orders, favourites, addresses, prescriptions, bag] = await Promise.all([
    listOrders(user.id, 3),
    listFavouriteKeys(user.id),
    listAddresses(user.id),
    listSavedPrescriptions(user.id),
    getBag(user.id),
  ]);
  const { picks, personal } = await suggestionsFor(user.id, bag);
  const first = user.name?.trim().split(/\s+/)[0];
  const active = orders.filter((o) => !["delivered", "cancelled", "refunded"].includes(o.status));

  const tiles = [
    { href: "/account/favourites", label: "Favourites", value: favourites.length, icon: IconHeart },
    { href: "/account/addresses", label: "Saved addresses", value: addresses.length, icon: IconMapPin },
    { href: "/account/prescriptions", label: "Saved prescriptions", value: prescriptions.length, icon: IconDocument },
  ];

  return (
    <div className="flex flex-col gap-12">
      <AccountTitle sub={`Signed in as ${user.email}.`}>{first ? `Hello, ${first}` : "Your account"}</AccountTitle>

      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {tiles.map(({ href, label, value, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full items-center justify-between gap-3 rounded-[1.25rem] border border-line p-3 transition-colors hover:bg-panel focus-visible:outline-2 focus-visible:outline-ink sm:rounded-[1.5rem] sm:p-5"
            >
              <span className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-panel text-brand group-hover:bg-surface sm:size-10">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block font-display text-2xl leading-none">{value}</span>
                  <span className="text-xs text-stone sm:text-sm">{label}</span>
                </span>
              </span>
              <IconArrowRight size={18} className="hidden shrink-0 text-accent-strong sm:block" />
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="orders-heading" className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4">
          <h2 id="orders-heading" className="font-display text-3xl">
            {active.length ? "In progress" : "Recent orders"}
          </h2>
          {orders.length > 0 && (
            <Link href="/account/orders" className="font-semibold underline decoration-accent decoration-2 underline-offset-4">
              All orders
            </Link>
          )}
        </div>
        {orders.length === 0 ? (
          <Empty title="No orders yet" action={<Link href="/eyeglasses" className={buttonClass("primary")}>Shop eyeglasses</Link>}>
            When you order while signed in, or with this email as a guest, it shows up here with its progress.
          </Empty>
        ) : (
          (active.length ? active : orders.slice(0, 1)).map((o) => <OrderCard key={o.id} order={o} />)
        )}
      </section>

      {picks.length > 0 && (
        <section aria-labelledby="picks-heading" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 id="picks-heading" className="font-display text-3xl">
              {personal ? "Picked for you" : "Somewhere to start"}
            </h2>
            <p className="text-sm text-stone">
              {personal
                ? "Based only on what you've saved, bagged and bought here. We don't track what you browse."
                : "Heart a few frames and we'll suggest others that share their shape, material and fit."}
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {picks.map((p, i) => (
              <li key={`${p.product.category}/${p.product.slug}`}>
                <ProductCard product={p.product} tone={TONES[i % TONES.length]} note={p.reason} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
