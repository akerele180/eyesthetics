"use client";

import Link from "@/components/ui/link";

import { IconBag } from "@/components/ui/icons";

import { cartCount, useCart } from "./cart-store";

/** Header bag button with the item count in its accessible name. `light` = over the purple hero. */
export function CartLink({ light = false }: { light?: boolean }) {
  const count = cartCount(useCart());
  return (
    <Link
      href="/bag"
      className={`relative inline-flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 ${
        light ? "hover:bg-surface/15 focus-visible:outline-surface" : "hover:bg-panel focus-visible:outline-ink"
      }`}
    >
      <span className="sr-only">{count > 0 ? `Bag, ${count} ${count === 1 ? "item" : "items"}` : "Bag, empty"}</span>
      <IconBag size={22} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 flex min-w-[1.15rem] items-center justify-center rounded-full bg-accent-strong px-1 text-[11px] leading-[1.15rem] font-bold text-surface ring-2 ring-surface"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
