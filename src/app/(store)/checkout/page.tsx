import type { Metadata } from "next";

import { CheckoutForm } from "@/components/cart/checkout-form";
import { getDeliveryZones } from "@/lib/catalogue/queries";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const zones = await getDeliveryZones();
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-14">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Checkout</h1>
      <div className="mt-8">
        <CheckoutForm zones={zones} />
      </div>
    </div>
  );
}
