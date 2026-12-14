import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutForm, type CheckoutAccount } from "@/components/cart/checkout-form";
import { listAddresses } from "@/lib/account/addresses";
import { getCustomer } from "@/lib/account/session";
import { getDeliveryZones } from "@/lib/catalogue/queries";
import { CheckoutSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-14">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Checkout</h1>
      <div className="mt-8">
        <Suspense fallback={<CheckoutSkeleton />}>
          <Checkout />
        </Suspense>
      </div>
    </div>
  );
}

/** Signed-in shoppers get their email and saved addresses; guests get the plain form. */
async function Checkout() {
  const [zones, session] = await Promise.all([getDeliveryZones(), getCustomer()]);
  let account: CheckoutAccount | undefined;
  if (session) {
    const addresses = await listAddresses(session.user.id);
    account = {
      email: session.user.email,
      addresses: addresses.map(({ id, fullName, phone, line1, line2, city, state }) => ({ id, fullName, phone, line1, line2, city, state })),
    };
  }
  return <CheckoutForm zones={zones} account={account} />;
}
