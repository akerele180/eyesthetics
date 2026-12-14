"use client";

import Link from "@/components/ui/link";
import { useMemo } from "react";

import { buttonClass } from "@/components/ui/button";
import { BagSkeleton } from "@/components/ui/skeleton";
import { productPath } from "@/lib/catalogue/products";
import { MAX_QUANTITY, type CartItem } from "@/lib/commerce/types";
import { frameSvg } from "@/lib/frames/drawing";
import { formatNaira } from "@/lib/money";

import { cartCount, cartSubtotal, removeFromCart, setQuantity, useCart, useCartReady } from "./cart-store";

function LineDrawing({ item }: { item: CartItem }) {
  // The drawing comes from our own frame spec, so the markup is trusted.
  const svg = useMemo(() => frameSvg(item.display.frame, { idPrefix: `bag-${item.key}` }), [item.display.frame, item.key]);
  return <div className="w-full [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function BagView() {
  const items = useCart();
  const ready = useCartReady();
  const count = cartCount(items);

  if (!ready) return <BagSkeleton />;
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-6 py-10">
        <p className="text-lg text-stone">Your bag is empty.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/eyeglasses" className={buttonClass("primary")}>
            Shop eyeglasses
          </Link>
          <Link href="/sunglasses" className={buttonClass("secondary", "lg")}>
            Shop sunglasses
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li key={item.key} className="grid grid-cols-[6.5rem_1fr] gap-4 py-6 sm:grid-cols-[9rem_1fr]">
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-panel p-3">
              <LineDrawing item={item} />
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={productPath({ category: item.category, slug: item.productSlug })}
                    className="font-display text-xl underline-offset-4 hover:underline"
                  >
                    {item.display.name}
                  </Link>
                  <p className="text-sm text-stone">{item.display.colourName}</p>
                  <p className="text-sm text-stone">{item.display.lensLabel}</p>
                </div>
                <p className="font-medium whitespace-nowrap">
                  {formatNaira(item.display.unitPriceKobo * item.quantity)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div role="group" aria-label={`Quantity of ${item.display.name}`} className="flex items-center rounded-full border border-ink/25">
                  <button
                    type="button"
                    onClick={() => setQuantity(item.key, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    className="flex size-10 items-center justify-center rounded-full text-lg disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    <span aria-hidden="true">−</span>
                    <span className="sr-only">Decrease quantity</span>
                  </button>
                  <span className="min-w-8 text-center font-medium" aria-live="polite">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(item.key, item.quantity + 1)}
                    disabled={item.quantity >= MAX_QUANTITY}
                    className="flex size-10 items-center justify-center rounded-full text-lg disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    <span aria-hidden="true">+</span>
                    <span className="sr-only">Increase quantity</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.key)}
                  className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  Remove<span className="sr-only"> {item.display.name}</span>
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside aria-labelledby="summary-heading" className="flex flex-col gap-4 self-start rounded-3xl bg-panel p-6 lg:sticky lg:top-24">
        <h2 id="summary-heading" className="font-display text-2xl">
          Summary
        </h2>
        <p className="flex justify-between">
          <span>
            Subtotal ({count} {count === 1 ? "item" : "items"})
          </span>
          <span className="font-medium">{formatNaira(cartSubtotal(items))}</span>
        </p>
        <p className="flex justify-between text-stone">
          <span>Delivery</span>
          <span>Calculated at checkout</span>
        </p>
        <Link href="/checkout" className={buttonClass("primary", "lg", "w-full")}>
          Check out
        </Link>
        <p className="text-sm text-stone">
          Secure payment by Paystack: card, bank transfer or USSD.
          {items.some((i) => i.usage === "prescription") && " You'll send your prescription after you pay."}
        </p>
      </aside>
    </div>
  );
}
