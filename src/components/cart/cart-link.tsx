"use client";

import Link from "next/link";

import { cartCount, useCart } from "./cart-store";

/** Header bag icon with the item count in its accessible name. */
export function CartLink() {
  const count = cartCount(useCart());
  return (
    <Link
      href="/bag"
      className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span className="sr-only">{count > 0 ? `Bag, ${count} ${count === 1 ? "item" : "items"}` : "Bag, empty"}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 8h14l-1 12H6z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </svg>
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-0.5 flex min-w-5 items-center justify-center rounded-full bg-accent-strong px-1 text-xs leading-5 font-medium text-surface"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
