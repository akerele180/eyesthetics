"use server";

/**
 * Starts a payment: validate the form, price the bag from the database, save a
 * pending checkout, then send the customer to Paystack. Creates NO order:
 * that happens only in the Paystack webhook once the payment is verified.
 */

import { randomBytes } from "node:crypto";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { checkouts, deliveryZones } from "@/db/schema";
import { saveAddressFromCheckout } from "@/lib/account/addresses";
import { getCustomer } from "@/lib/account/session";
import { isNigerianState, zoneForState } from "@/lib/commerce/delivery";
import { normalisePhone } from "@/lib/commerce/phone";
import { CartError, parseCart, priceCart } from "@/lib/commerce/pricing";
import { cartItemKey } from "@/lib/commerce/types";
import { initializeTransaction, paystackConfigured } from "@/lib/paystack";
import { SITE_URL } from "@/lib/site";

export type CheckoutFormState = {
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Current server prices per bag line, when they differ from what the browser showed. */
  repriced?: Record<string, number>;
};

type Field = "email" | "phone" | "fullName" | "line1" | "city" | "state";

/**
 * Where Paystack sends the customer back. The configured site URL in production;
 * until a domain is set, the address the customer is actually using (e.g. an
 * ngrok tunnel on a phone), so the return link works on that device.
 */
async function returnOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return SITE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE_URL;
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() === "https" ? "https" : "http";
  return `${proto}://${host}`;
}

export async function startCheckout(_prev: CheckoutFormState, form: FormData): Promise<CheckoutFormState> {
  if (!paystackConfigured()) {
    return { error: "Payments aren't set up yet. Please try again later." };
  }

  const get = (k: string) => String(form.get(k) ?? "").trim();
  // Signed in: the order belongs to the account and uses its (verified) email.
  const session = await getCustomer();
  const email = session ? session.user.email.toLowerCase() : get("email").toLowerCase();
  const phoneRaw = get("phone");
  const fullName = get("fullName");
  const line1 = get("line1");
  const line2 = get("line2");
  const city = get("city");
  const state = get("state");

  const fieldErrors: CheckoutFormState["fieldErrors"] = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) fieldErrors.email = "Enter a valid email address.";
  const phone = normalisePhone(phoneRaw);
  if (!phone) fieldErrors.phone = "Enter a Nigerian mobile number, e.g. 0803 123 4567.";
  if (fullName.length < 2 || fullName.length > 120) fieldErrors.fullName = "Enter the name of the person receiving the order.";
  if (line1.length < 4 || line1.length > 200) fieldErrors.line1 = "Enter a street address.";
  if (city.length < 2 || city.length > 80) fieldErrors.city = "Enter a town or city.";
  if (!isNigerianState(state)) fieldErrors.state = "Choose a state.";
  if (Object.keys(fieldErrors).length) return { error: "Please check the highlighted fields.", fieldErrors };

  let priced: Awaited<ReturnType<typeof priceCart>>;
  try {
    const items = parseCart(JSON.parse(get("cart") || "[]"));
    priced = await priceCart(items);
  } catch (error) {
    if (error instanceof CartError) return { error: error.message };
    if (error instanceof SyntaxError) return { error: "Your bag couldn't be read. Please refresh the page." };
    throw error;
  }

  const zoneId = zoneForState(state as Parameters<typeof zoneForState>[0]);
  const zone = await db.query.deliveryZones.findFirst({ where: eq(deliveryZones.id, zoneId) });
  if (!zone) throw new Error(`Delivery zone "${zoneId}" missing from the database (run npm run db:seed).`);
  const totalKobo = priced.subtotalKobo + zone.feeKobo;

  // The customer must pay exactly what they were shown. If prices changed, say so and show the new ones.
  const expected = Number(get("expectedTotalKobo"));
  if (expected !== totalKobo) {
    return {
      error: "Some prices have changed since you added these to your bag. Please check the new total, then pay.",
      repriced: Object.fromEntries(
        priced.lines.map((l) => [cartItemKey(l), l.unitFrameKobo + l.unitLensKobo]),
      ),
    };
  }

  const reference = `eye-${randomBytes(12).toString("hex")}`;
  if (session && form.get("saveAddress") === "yes") {
    await saveAddressFromCheckout(session.user.id, { fullName, phone: phone!, line1, line2, city, state });
  }

  await db.insert(checkouts).values({
    reference,
    customerId: session?.user.id ?? null,
    email,
    phone: phone!,
    address: { fullName, line1, line2: line2 || undefined, city, state },
    deliveryZoneId: zone.id,
    lines: priced.lines,
    subtotalKobo: priced.subtotalKobo,
    deliveryKobo: zone.feeKobo,
    totalKobo,
  });

  let authorizationUrl: string;
  try {
    const init = await initializeTransaction({
      email,
      amountKobo: totalKobo,
      reference,
      callbackUrl: `${await returnOrigin()}/checkout/complete?reference=${reference}`,
      metadata: { source: "eyesthetics-web" },
    });
    authorizationUrl = init.authorization_url;
  } catch (error) {
    console.error("[checkout] Paystack initialize failed", error);
    return { error: "We couldn't reach our payment provider. Nothing was charged. Please try again in a moment." };
  }

  // Outside try/catch: redirect() works by throwing.
  redirect(authorizationUrl);
}
