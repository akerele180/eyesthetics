"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";

import { startCheckout, type CheckoutFormState } from "@/app/(store)/checkout/actions";
import { buttonClass } from "@/components/ui/button";
import { NIGERIAN_STATES, isNigerianState, zoneForState, type DeliveryZone } from "@/lib/commerce/delivery";
import { formatNaira } from "@/lib/money";

import { cartSubtotal, repriceCart, useCart } from "./cart-store";

const input =
  "min-h-12 w-full rounded-xl border border-ink/25 bg-surface px-4 text-base aria-[invalid=true]:border-2 aria-[invalid=true]:border-accent-strong focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

function Field({
  name,
  label,
  error,
  hint,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = `f-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-stone">
          {hint}
        </p>
      )}
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm font-medium text-accent-strong">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.5v.01" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutForm({ zones }: { zones: DeliveryZone[] }) {
  const items = useCart();
  const [state, formAction, pending] = useActionState<CheckoutFormState, FormData>(startCheckout, {});
  const [region, setRegion] = useState("");

  // Prices changed on the server: show the new ones before the customer pays.
  useEffect(() => {
    if (state.repriced) repriceCart(state.repriced);
  }, [state.repriced]);

  const subtotal = cartSubtotal(items);
  const zone = isNigerianState(region) ? zones.find((z) => z.id === zoneForState(region)) : undefined;
  const total = subtotal + (zone?.feeKobo ?? 0);
  const fe = state.fieldErrors ?? {};

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-6 py-10">
        <p className="text-lg text-stone">Your bag is empty.</p>
        <Link href="/eyeglasses" className={buttonClass("primary")}>
          Shop eyeglasses
        </Link>
      </div>
    );
  }

  const cartPayload = JSON.stringify(
    items.map(({ category, productSlug, colourSlug, usage, lensOptionId, quantity }) => ({
      category,
      productSlug,
      colourSlug,
      usage,
      lensOptionId,
      quantity,
    })),
  );

  return (
    <form
      noValidate
      // Submit by hand rather than via the action prop: React resets a form after
      // an action, which would clear the fields (and desync the state dropdown)
      // whenever the server returns an error. The bag needs JavaScript anyway.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="grid gap-10 lg:grid-cols-[1.4fr_1fr]"
    >
      <input type="hidden" name="cart" value={cartPayload} />
      <input type="hidden" name="expectedTotalKobo" value={total} />

      <div className="flex flex-col gap-10">
        {state.error && (
          <div role="alert" className="rounded-2xl border-2 border-accent-strong p-4 font-medium">
            {state.error}
          </div>
        )}

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 font-serif text-2xl">Contact</legend>
          <Field name="email" label="Email" hint="For your receipt and order updates." error={fe.email}>
            {(p) => <input {...p} name="email" type="email" autoComplete="email" required className={input} />}
          </Field>
          <Field name="phone" label="Phone number" hint="So the courier can reach you." error={fe.phone}>
            {(p) => <input {...p} name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="0803 123 4567" required className={input} />}
          </Field>
        </fieldset>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 font-serif text-2xl">Delivery</legend>
          <Field name="fullName" label="Full name" error={fe.fullName}>
            {(p) => <input {...p} name="fullName" autoComplete="name" required className={input} />}
          </Field>
          <Field name="line1" label="Street address" error={fe.line1}>
            {(p) => <input {...p} name="line1" autoComplete="address-line1" required className={input} />}
          </Field>
          <Field name="line2" label="Landmark, apartment or estate (optional)">
            {(p) => <input {...p} name="line2" autoComplete="address-line2" className={input} />}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="city" label="Town or city" error={fe.city}>
              {(p) => <input {...p} name="city" autoComplete="address-level2" required className={input} />}
            </Field>
            <Field name="state" label="State" error={fe.state}>
              {(p) => (
                <select
                  {...p}
                  name="state"
                  autoComplete="address-level1"
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className={input}
                >
                  <option value="" disabled>
                    Choose a state
                  </option>
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
        </fieldset>
      </div>

      <aside aria-labelledby="order-heading" className="flex flex-col gap-4 self-start rounded-3xl bg-panel p-6 lg:sticky lg:top-24">
        <h2 id="order-heading" className="font-serif text-2xl">
          Your order
        </h2>
        <ul className="flex flex-col gap-3 text-sm">
          {items.map((i) => (
            <li key={i.key} className="flex justify-between gap-4">
              <span>
                {i.quantity} × {i.display.name}, {i.display.colourName}
                <span className="block text-stone">{i.display.lensLabel}</span>
              </span>
              <span className="whitespace-nowrap">{formatNaira(i.display.unitPriceKobo * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 border-t border-ink/10 pt-4">
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatNaira(subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span>Delivery{zone ? ` (${zone.name})` : ""}</span>
            <span>{zone ? formatNaira(zone.feeKobo) : "Choose a state"}</span>
          </p>
          {zone && <p className="text-sm text-stone">Usually {zone.estimate}.</p>}
          <p className="flex justify-between border-t border-ink/10 pt-3 text-lg font-medium">
            <span>Total</span>
            <span aria-live="polite">{formatNaira(total)}</span>
          </p>
        </div>
        <button type="submit" disabled={pending || !zone} className={buttonClass("primary", "lg", "w-full")}>
          {pending ? "Taking you to payment…" : zone ? `Pay ${formatNaira(total)}` : "Choose a state to continue"}
        </button>
        <p className="text-sm text-stone">
          You&apos;ll pay on Paystack&apos;s secure page by card, bank transfer or USSD, then come back here.
        </p>
      </aside>
    </form>
  );
}
