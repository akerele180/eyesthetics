"use client";

/**
 * The bag, kept in the browser (localStorage) so browsing never touches the
 * server. Prices here are for display only; checkout re-prices on the server.
 * Shared across tabs via the storage event. Wrapped in try/catch: storage can
 * be blocked (private mode, in-app browsers), and the bag then lasts the visit.
 */

import { useSyncExternalStore } from "react";

import { cartItemKey, MAX_QUANTITY, type CartItem } from "@/lib/commerce/types";

const KEY = "eyesthetics.bag.v1";
const EMPTY: CartItem[] = [];

let memory: CartItem[] = EMPTY;
let snapshot: CartItem[] | null = null;
const listeners = new Set<() => void>();

function read(): CartItem[] {
  if (snapshot) return snapshot;
  try {
    const raw = localStorage.getItem(KEY);
    snapshot = raw ? (JSON.parse(raw) as CartItem[]) : EMPTY;
  } catch {
    snapshot = memory;
  }
  return snapshot;
}

function write(items: CartItem[]) {
  memory = items;
  snapshot = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Storage unavailable: keep the in-memory copy for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      snapshot = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The bag. Empty on the server and during hydration, then the stored bag. */
export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

const noop = () => () => {};
/**
 * False on the server and during hydration, when the stored bag can't be read
 * yet. Pages use it to show a placeholder instead of a wrong "Your bag is empty".
 */
export function useCartReady() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.display.unitPriceKobo * i.quantity, 0);

export function addToCart(item: Omit<CartItem, "key" | "quantity">, quantity = 1) {
  const key = cartItemKey(item);
  const items = read();
  const existing = items.find((i) => i.key === key);
  write(
    existing
      ? items.map((i) => (i.key === key ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + quantity) } : i))
      : [...items, { ...item, key, quantity }],
  );
}

export function setQuantity(key: string, quantity: number) {
  const q = Math.max(1, Math.min(MAX_QUANTITY, Math.round(quantity)));
  write(read().map((i) => (i.key === key ? { ...i, quantity: q } : i)));
}

export function removeFromCart(key: string) {
  write(read().filter((i) => i.key !== key));
}

/** Apply server prices after checkout found they changed. */
export function repriceCart(prices: Record<string, number>) {
  write(
    read().map((i) =>
      prices[i.key] !== undefined ? { ...i, display: { ...i.display, unitPriceKobo: prices[i.key] } } : i,
    ),
  );
}

export function clearCart() {
  write(EMPTY);
}

/** Replace the whole bag (account sync, "Buy again"). */
export function replaceCart(items: CartItem[]) {
  write(items.length ? items : EMPTY);
}

/** Read the bag outside React. */
export const currentCart = () => read();

/** Listen for bag changes outside React (account sync). Returns an unsubscribe function. */
export const onCartChange = (listener: () => void) => subscribe(listener);
