"use server";

/**
 * Called by the browser to keep favourites and the bag in step with the
 * account. Server actions get Next's same-origin check; each one checks the
 * session itself and only ever touches the signed-in shopper's own rows.
 */

import { getBag, putBag } from "@/lib/account/bag";
import { addFavourites, isFavouriteKey, listFavouriteKeys, removeFavourite, type FavouriteKey } from "@/lib/account/favourites";
import { getCustomer } from "@/lib/account/session";
import { CartError } from "@/lib/commerce/pricing";
import { cartItemKey, MAX_QUANTITY, type CartItem } from "@/lib/commerce/types";

export type SyncResult = { signedIn: false } | { signedIn: true; favourites: FavouriteKey[]; bag: CartItem[] };

/** First sync after sign-in (or a new tab): merge this device's favourites and bag into the account. */
export async function syncAccount(input: { favourites: unknown; bag: unknown }): Promise<SyncResult> {
  const session = await getCustomer();
  if (!session) return { signedIn: false };
  const id = session.user.id;

  const local = Array.isArray(input.favourites) ? input.favourites.filter(isFavouriteKey) : [];
  if (local.length) await addFavourites(id, local);

  const server = await getBag(id);
  const merged = [...server];
  if (Array.isArray(input.bag)) {
    for (const raw of input.bag.slice(0, 20) as CartItem[]) {
      try {
        const key = cartItemKey(raw);
        const hit = merged.find((i) => i.key === key);
        if (hit) hit.quantity = Math.max(hit.quantity, Math.min(MAX_QUANTITY, Number(raw.quantity) || 1));
        else merged.push(raw);
      } catch {
        // Skip anything malformed.
      }
    }
  }
  let bag: CartItem[] = server;
  try {
    bag = await putBag(id, merged.slice(0, 20));
  } catch (error) {
    if (!(error instanceof CartError)) throw error;
  }
  return { signedIn: true, favourites: await listFavouriteKeys(id), bag };
}

export async function setFavourite(key: unknown, on: boolean): Promise<{ ok: boolean }> {
  const session = await getCustomer();
  if (!session || !isFavouriteKey(key)) return { ok: false };
  if (on) await addFavourites(session.user.id, [key]);
  else await removeFavourite(session.user.id, key);
  return { ok: true };
}

export async function saveBag(items: unknown): Promise<{ ok: boolean }> {
  const session = await getCustomer();
  if (!session) return { ok: false };
  try {
    await putBag(session.user.id, items);
    return { ok: true };
  } catch (error) {
    if (error instanceof CartError) return { ok: false };
    throw error;
  }
}
