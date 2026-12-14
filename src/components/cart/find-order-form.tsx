"use client";

import { startTransition, useActionState, useId } from "react";

import { findOrder, type FindOrderState } from "@/app/(store)/orders/actions";
import { buttonClass } from "@/components/ui/button";

const input =
  "min-h-12 w-full rounded-xl border border-ink/25 bg-surface px-4 text-base focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

export function FindOrderForm() {
  const [state, action, pending] = useActionState<FindOrderState, FormData>(findOrder, {});
  const ids = { number: useId(), email: useId(), error: useId() };
  return (
    <form
      // Manual submit: React would otherwise clear the fields after a "not found" reply.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.number} className="font-medium">Order number</label>
        <input
          id={ids.number}
          name="number"
          required
          autoComplete="off"
          placeholder="EYE-1001"
          aria-describedby={state.error ? ids.error : undefined}
          className={input}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.email} className="font-medium">Email used at checkout</label>
        <input
          id={ids.email}
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-describedby={state.error ? ids.error : undefined}
          className={input}
        />
      </div>
      {state.error && (
        <p id={ids.error} role="alert" className="font-medium text-accent-strong">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full sm:w-fit")}>
        {pending ? "Looking…" : "Find my order"}
      </button>
    </form>
  );
}
