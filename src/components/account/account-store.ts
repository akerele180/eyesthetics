"use client";

/**
 * Favourites and the "signed in" hint, kept in the browser.
 *
 * - Guests can heart frames; they live in localStorage on this device.
 * - When signed in, the account is the source of truth: on sign-in (and once
 *   per tab after that) this device's favourites and bag merge into the
 *   account, then each change is saved there too.
 * - The hint only decides whether to try syncing; the server checks the real
 *   session every time. Signing out clears favourites and the bag from this
 *   device (shared phones are common).
 */

import { useSyncExternalStore } from "react";

import { currentCart, onCartChange, replaceCart } from "@/components/cart/cart-store";
import { saveBag, setFavourite, syncAccount } from "@/app/(store)/account/sync-actions";

const FAV_KEY = "eyesthetics.favourites.v1";
const HINT_KEY = "eyesthetics.account.v1";
const SYNCED_KEY = "eyesthetics.account.synced";

const EMPTY: string[] = [];
let favSnapshot: string[] | null = null;
let memoryFavs: string[] = EMPTY;
const listeners = new Set<() => void>();

const storage = {
  get(k: string, s: Storage | undefined = globalThis.localStorage) {
    try {
      return s?.getItem(k) ?? null;
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null, s: Storage | undefined = globalThis.localStorage) {
    try {
      if (v === null) s?.removeItem(k);
      else s?.setItem(k, v);
    } catch {
      // Storage blocked: this visit only.
    }
  },
};

function readFavs(): string[] {
  if (favSnapshot) return favSnapshot;
  const raw = storage.get(FAV_KEY);
  try {
    favSnapshot = raw ? (JSON.parse(raw) as string[]) : memoryFavs;
  } catch {
    favSnapshot = EMPTY;
  }
  return favSnapshot;
}

function writeFavs(list: string[]) {
  memoryFavs = list;
  favSnapshot = list;
  storage.set(FAV_KEY, JSON.stringify(list));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAV_KEY) {
      favSnapshot = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const favouriteKey = (category: string, slug: string) => `${category}/${slug}`;

export function useFavourites() {
  return useSyncExternalStore(subscribe, readFavs, () => EMPTY);
}

const signedInHint = () => storage.get(HINT_KEY) === "1";

export async function toggleFavourite(key: string) {
  const on = !readFavs().includes(key);
  writeFavs(on ? [key, ...readFavs()] : readFavs().filter((k) => k !== key));
  if (signedInHint()) {
    const res = await setFavourite(key, on).catch(() => ({ ok: false }));
    if (!res.ok) void runSync(true);
  }
}

// --- Account sync -------------------------------------------------------------

let syncing: Promise<void> | null = null;
let stopBagWatch: (() => void) | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let applyingServerBag = false;

function watchBag() {
  if (stopBagWatch) return;
  stopBagWatch = onCartChange(() => {
    if (applyingServerBag || !signedInHint()) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void saveBag(currentCart()).catch(() => {}), 800);
  });
}

/** Merge this device into the account. `force` re-runs even if this tab already synced. */
export function runSync(force = false): Promise<void> {
  if (syncing) return syncing;
  if (!force && storage.get(SYNCED_KEY, globalThis.sessionStorage) === "1") {
    watchBag();
    return Promise.resolve();
  }
  syncing = (async () => {
    try {
      const res = await syncAccount({ favourites: readFavs(), bag: currentCart() });
      if (!res.signedIn) return forgetDevice();
      storage.set(HINT_KEY, "1");
      storage.set(SYNCED_KEY, "1", globalThis.sessionStorage);
      writeFavs(res.favourites);
      applyingServerBag = true;
      replaceCart(res.bag);
      applyingServerBag = false;
      watchBag();
    } catch {
      // Offline or server error: try again on the next page load.
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

/** After signing in: remember it on this device, then sync. */
export function markSignedIn() {
  storage.set(HINT_KEY, "1");
  storage.set(SYNCED_KEY, null, globalThis.sessionStorage);
  return runSync(true);
}

/** On sign-out (or an expired session): remove account data from this device. */
export function forgetDevice() {
  storage.set(HINT_KEY, null);
  storage.set(SYNCED_KEY, null, globalThis.sessionStorage);
  stopBagWatch?.();
  stopBagWatch = null;
  writeFavs(EMPTY);
  applyingServerBag = true;
  replaceCart([]);
  applyingServerBag = false;
}

/** On page load: sync if this device was signed in. Does nothing for guests (no request). */
export function resumeSync() {
  if (signedInHint()) void runSync();
}

/** On account pages (the server confirmed the session): first time on this device, e.g. back from Google, sign it in here. */
export function confirmSignedIn() {
  if (signedInHint()) void runSync();
  else void markSignedIn();
}
