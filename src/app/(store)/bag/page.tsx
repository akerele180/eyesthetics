import type { Metadata } from "next";

import { BagView } from "@/components/cart/bag-view";

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false, follow: true },
};

export default function BagPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-14">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Your bag</h1>
      <div className="mt-8">
        <BagView />
      </div>
    </div>
  );
}
