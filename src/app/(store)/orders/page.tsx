import type { Metadata } from "next";

import { FindOrderForm } from "@/components/cart/find-order-form";

export const metadata: Metadata = {
  title: "Find your order",
  description: "Check your order status or send your prescription.",
  robots: { index: false, follow: true },
};

export default function FindOrderPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-12 sm:py-16">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Find your order</h1>
      <p className="text-lg text-stone">
        Check your order&apos;s progress or send your prescription. Your order number starts with EYE and was shown
        after you paid.
      </p>
      <FindOrderForm />
    </div>
  );
}
