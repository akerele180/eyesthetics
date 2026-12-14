"use client";

import { startTransition, useActionState, useId } from "react";

import { subscribeAction, type NewsletterState } from "@/app/(store)/newsletter/actions";
import { IconArrowRight, IconCheck, IconMail } from "@/components/ui/icons";

/** Newsletter sign-up for the dark footer band. Double opt-in: we email a confirm link. */
export function NewsletterSignup({ source = "footer" }: { source?: string }) {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeAction, {});
  const ids = { email: useId(), help: useId(), error: useId() };

  if (state.ok) {
    return (
      <p role="status" className="flex items-start gap-3 rounded-[1.5rem] bg-surface/10 p-5 text-surface ring-1 ring-surface/20">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-ink">
          <IconCheck size={18} />
        </span>
        <span>
          <span className="block font-semibold">Almost there. Check your inbox.</span>
          <span className="text-sm text-surface/80">Tap the link we sent to confirm. Nothing arrives until you do.</span>
        </span>
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="source" value={source} />
      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
      <label htmlFor={ids.email} className="font-semibold text-surface">
        Your email
      </label>
      <div className="flex flex-col gap-2 rounded-[1.75rem] bg-surface p-1.5 sm:flex-row sm:rounded-full">
        <span className="hidden items-center pl-3 text-stone sm:flex">
          <IconMail size={20} />
        </span>
        <input
          id={ids.email}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(state.error)}
          aria-describedby={`${ids.help}${state.error ? ` ${ids.error}` : ""}`}
          className="min-h-12 flex-1 rounded-full bg-transparent px-4 text-base text-ink placeholder:text-stone/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-2"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 font-semibold text-surface transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.98]"
        >
          {pending ? "Signing you up…" : "Sign up"}
          {!pending && <IconArrowRight size={18} />}
        </button>
      </div>
      {state.error && (
        <p id={ids.error} role="alert" className="flex items-center gap-2 text-sm font-semibold text-surface">
          <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-ink">!</span>
          {state.error}
        </p>
      )}
      <p id={ids.help} className="text-sm text-surface/70">
        We&apos;ll email you once to confirm. Unsubscribe any time from any email. We never share your address.
      </p>
    </form>
  );
}
