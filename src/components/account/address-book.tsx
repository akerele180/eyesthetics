"use client";

import { startTransition, useActionState, useEffect, useState } from "react";

import { deleteAddressAction, saveAddressAction, setDefaultAddressAction, type FormState } from "@/app/(store)/account/actions";
import type { SavedAddress } from "@/components/cart/checkout-form";
import { buttonClass } from "@/components/ui/button";
import { IconMapPin, IconPlus } from "@/components/ui/icons";
import { NIGERIAN_STATES } from "@/lib/commerce/delivery";
import { displayPhone } from "@/lib/commerce/phone";

type Address = SavedAddress & { isDefault: boolean };

const input =
  "min-h-12 w-full rounded-xl border border-ink/25 bg-surface px-4 text-base aria-[invalid=true]:border-2 aria-[invalid=true]:border-error focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

function AddressForm({ address, onDone }: { address?: Address; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAddressAction, {});
  const fe = state.fieldErrors ?? {};
  const prefix = address?.id ?? "new";
  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  const field = (name: keyof NonNullable<FormState["fieldErrors"]>, label: string, el: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode) => {
    const id = `${prefix}-${name}`;
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {el({ id, "aria-invalid": Boolean(fe[name]), "aria-describedby": fe[name] ? `${id}-error` : undefined })}
        {fe[name] && (
          <p id={`${id}-error`} className="text-sm font-medium text-error">
            {fe[name]}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-4 rounded-[1.75rem] border border-line p-5 sm:p-6"
    >
      {address && <input type="hidden" name="id" value={address.id} />}
      {state.error && (
        <p role="alert" className="rounded-xl border-2 border-error p-3 font-medium">
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("fullName", "Full name", (p) => <input {...p} name="fullName" autoComplete="name" defaultValue={address?.fullName} className={input} />)}
        {field("phone", "Phone number", (p) => <input {...p} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" defaultValue={address ? displayPhone(address.phone) : undefined} className={input} />)}
      </div>
      {field("line1", "Street address", (p) => <input {...p} name="line1" autoComplete="address-line1" defaultValue={address?.line1} className={input} />)}
      {field("line2", "Landmark, apartment or estate (optional)", (p) => <input {...p} name="line2" autoComplete="address-line2" defaultValue={address?.line2 ?? undefined} className={input} />)}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("city", "Town or city", (p) => <input {...p} name="city" autoComplete="address-level2" defaultValue={address?.city} className={input} />)}
        {field("state", "State", (p) => (
          <select {...p} name="state" autoComplete="address-level1" defaultValue={address?.state ?? ""} className={input}>
            <option value="" disabled>
              Choose a state
            </option>
            {NIGERIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        ))}
      </div>
      {!address && (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="makeDefault" value="yes" className="size-5 accent-[var(--color-ink)]" />
          Use this as my default address
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className={buttonClass("primary")}>
          {pending ? "Saving…" : "Save address"}
        </button>
        <button type="button" onClick={onDone} className={buttonClass("secondary")}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function AddressBook({ addresses }: { addresses: Address[] }) {
  const [editing, setEditing] = useState<string | null>(addresses.length === 0 ? "new" : null);
  const [busy, setBusy] = useState<string | null>(null);
  const close = () => setEditing(null);

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-4 md:grid-cols-2">
        {addresses.map((a) =>
          editing === a.id ? (
            <li key={a.id} className="md:col-span-2">
              <AddressForm address={a} onDone={close} />
            </li>
          ) : (
            <li key={a.id} className="flex flex-col gap-4 rounded-[1.75rem] bg-panel p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold">
                  <IconMapPin size={20} className="text-brand" />
                  {a.fullName}
                </p>
                {a.isDefault && <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold">Default</span>}
              </div>
              <p className="text-sm leading-relaxed text-stone">
                {a.line1}
                {a.line2 && (
                  <>
                    <br />
                    {a.line2}
                  </>
                )}
                <br />
                {a.city}, {a.state}
                <br />
                {displayPhone(a.phone)}
              </p>
              <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                <button type="button" onClick={() => setEditing(a.id)} className="underline decoration-accent decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink">
                  Edit<span className="sr-only"> address for {a.fullName}, {a.line1}</span>
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={async () => {
                      setBusy(a.id);
                      await setDefaultAddressAction(a.id);
                      setBusy(null);
                    }}
                    className="underline decoration-accent decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    Make default<span className="sr-only">: {a.line1}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={async () => {
                    if (!window.confirm(`Delete the address at ${a.line1}?`)) return;
                    setBusy(a.id);
                    await deleteAddressAction(a.id);
                    setBusy(null);
                  }}
                  className="text-error underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
                >
                  Delete<span className="sr-only"> address at {a.line1}</span>
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
      {editing === "new" ? (
        <AddressForm onDone={close} />
      ) : (
        <button type="button" onClick={() => setEditing("new")} className={buttonClass("secondary", "md", "w-fit gap-2")}>
          <IconPlus size={18} />
          Add an address
        </button>
      )}
    </div>
  );
}
