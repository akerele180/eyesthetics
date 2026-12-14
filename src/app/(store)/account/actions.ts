"use server";

/**
 * Account changes. Each action checks the shopper's session itself and only
 * touches their own rows (every query is scoped by their id).
 */

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { colourways, customers, orderItems, orders, prescriptions, products } from "@/db/schema";
import { addAddress, deleteAddress, setDefaultAddress, updateAddress, validateAddress, type AddressField } from "@/lib/account/addresses";
import { rebuildCartItems } from "@/lib/account/cart-items";
import { forgetPrescription, reusePrescription, ReuseError } from "@/lib/account/prescriptions";
import { assertCustomer } from "@/lib/account/session";
import type { CartItem } from "@/lib/commerce/types";
import { customerAuth } from "@/lib/customer-auth";

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Partial<Record<AddressField | "name", string>> };

const fields = (form: FormData) =>
  Object.fromEntries((["fullName", "phone", "line1", "line2", "city", "state"] as const).map((k) => [k, String(form.get(k) ?? "")])) as Record<AddressField, string>;

export async function saveAddressAction(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await assertCustomer();
  const checked = validateAddress(fields(form));
  if (checked.errors) return { error: "Please check the highlighted fields.", fieldErrors: checked.errors };
  const id = String(form.get("id") ?? "");
  try {
    if (id) {
      if (!(await updateAddress(user.id, id, checked.value))) return { error: "That address isn't in your account." };
    } else {
      await addAddress(user.id, checked.value, form.get("makeDefault") === "yes");
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "That didn't save. Please try again." };
  }
  revalidatePath("/account/addresses");
  return { ok: true };
}

export async function deleteAddressAction(id: string) {
  const { user } = await assertCustomer();
  await deleteAddress(user.id, id);
  revalidatePath("/account/addresses");
}

export async function setDefaultAddressAction(id: string) {
  const { user } = await assertCustomer();
  await setDefaultAddress(user.id, id);
  revalidatePath("/account/addresses");
}

export async function updateNameAction(_prev: FormState, form: FormData): Promise<FormState> {
  await assertCustomer();
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 1 || name.length > 80) return { fieldErrors: { name: "Enter a name up to 80 characters." } };
  await customerAuth.api.updateUser({ headers: await headers(), body: { name } });
  revalidatePath("/account", "layout");
  return { ok: true };
}

export async function forgetPrescriptionAction(id: string) {
  const { user } = await assertCustomer();
  await forgetPrescription(user.id, id);
  revalidatePath("/account/prescriptions");
}

export async function reusePrescriptionAction(savedId: string, orderReference: string): Promise<{ error?: string }> {
  const { user } = await assertCustomer();
  try {
    await reusePrescription(user.id, savedId, orderReference);
  } catch (error) {
    if (error instanceof ReuseError) return { error: error.message };
    throw error;
  }
  revalidatePath("/checkout/complete");
  return {};
}

/** The lines of one of your past orders, rebuilt from today's catalogue, for "Buy again". */
export async function buyAgainAction(orderId: string): Promise<{ items: CartItem[]; dropped: number } | { error: string }> {
  const { user } = await assertCustomer();
  const rows = await db
    .select({ item: orderItems, product: products, colour: colourways })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(colourways, eq(colourways.id, orderItems.colourwayId))
    .innerJoin(products, eq(products.id, colourways.productId))
    .where(and(eq(orders.id, orderId), eq(orders.customerId, user.id)));
  if (rows.length === 0) return { error: "We couldn't find that order in your account." };
  return rebuildCartItems(
    rows.map(({ item, product, colour }) => ({
      category: product.category,
      productSlug: product.slug,
      colourSlug: colour.slug,
      usage: item.lensUsage,
      lensOptionId: (item.lensOptionId as CartItem["lensOptionId"]) ?? null,
      quantity: item.quantity,
    })),
  );
}

/**
 * Deletes the account: sign-in methods, sessions, addresses, favourites, the
 * synced bag, and saved prescriptions are removed from the account. Orders are
 * business records and stay, no longer linked to an account.
 */
export async function deleteAccountAction(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await assertCustomer();
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== "delete") {
    return { error: 'Type "delete" to confirm.' };
  }
  await db.transaction(async (trx) => {
    await trx.update(prescriptions).set({ savedAt: null }).where(eq(prescriptions.customerId, user.id));
    await trx.delete(customers).where(eq(customers.id, user.id)); // cascades to sessions, accounts, passkeys, addresses, favourites, bag
  });
  redirect("/account/sign-in?deleted=1");
}
