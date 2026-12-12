"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { clearCart } from "./cart-store";

/** Empties the bag once the order is confirmed. */
export function ClearCartOnPaid() {
  useEffect(() => {
    clearCart();
  }, []);
  return null;
}

/** Re-checks the status every few seconds while we wait for Paystack's webhook (up to ~2 minutes). */
export function RefreshWhilePending({ everyMs = 3000, maxTries = 40 }: { everyMs?: number; maxTries?: number }) {
  const router = useRouter();
  useEffect(() => {
    let tries = 0;
    const id = setInterval(() => {
      tries += 1;
      if (tries > maxTries) clearInterval(id);
      else router.refresh();
    }, everyMs);
    return () => clearInterval(id);
  }, [router, everyMs, maxTries]);
  return null;
}
