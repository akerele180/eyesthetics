"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useId, useState } from "react";

import { deleteAccountAction, updateNameAction, type FormState } from "@/app/(store)/account/actions";
import { buttonClass } from "@/components/ui/button";
import { IconKey } from "@/components/ui/icons";
import { customerAuthClient } from "@/lib/customer-auth-client";

import { forgetDevice } from "./account-store";

const input =
  "min-h-12 w-full rounded-xl border border-ink/25 bg-surface px-4 text-base aria-[invalid=true]:border-2 aria-[invalid=true]:border-error focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateNameAction, {});
  const id = useId();
  const error = state.fieldErrors?.name;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor={id} className="font-medium">
        Your name
      </label>
      <div className="flex flex-wrap gap-3">
        <input id={id} name="name" defaultValue={name} autoComplete="name" maxLength={80} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-e` : undefined} className={`${input} max-w-sm`} />
        <button type="submit" disabled={pending} className={buttonClass("secondary")}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <p id={`${id}-e`} role="status" aria-live="polite" className={error ? "text-sm font-medium text-error" : "text-sm text-stone"}>
        {error ?? (state.ok ? "Saved." : "")}
      </p>
    </form>
  );
}

function deviceName() {
  const ua = navigator.userAgent;
  const device = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Device";
  const browser = /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /Firefox/.test(ua) ? "Firefox" : "Browser";
  return `${device} · ${browser}`;
}

export function Passkeys({ passkeys }: { passkeys: { id: string; name: string | null; createdAt: string | null }[] }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; msg?: string; error?: string }>({ busy: false });
  return (
    <div className="flex flex-col gap-3">
      {passkeys.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line">
          {passkeys.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="flex items-center gap-3">
                <IconKey size={20} className="text-brand" />
                <span>
                  <span className="block font-medium">{p.name ?? "Passkey"}</span>
                  {p.createdAt && <span className="text-sm text-stone">Added {new Date(p.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span>}
                </span>
              </span>
              <button
                type="button"
                disabled={state.busy}
                onClick={async () => {
                  if (!window.confirm(`Remove the passkey "${p.name ?? "Passkey"}"? You can still sign in with an email code.`)) return;
                  setState({ busy: true });
                  const res = await customerAuthClient.passkey.deletePasskey({ id: p.id });
                  if (res?.error) return setState({ busy: false, error: "That didn't work. Please try again." });
                  setState({ busy: false, msg: "Passkey removed." });
                  router.refresh();
                }}
                className="text-sm font-semibold text-error underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
              >
                Remove<span className="sr-only"> {p.name ?? "passkey"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        disabled={state.busy}
        onClick={async () => {
          setState({ busy: true });
          const res = await customerAuthClient.passkey.addPasskey({ name: deviceName() });
          if (res?.error) {
            const cancelled = /abort|cancel|not allowed|NotAllowed/i.test(res.error.message ?? "");
            return setState({ busy: false, error: cancelled ? "Cancelled. Try again when you're ready." : "That didn't work on this device. You can keep using email codes." });
          }
          setState({ busy: false, msg: "Passkey added. Next time, choose “Sign in with a passkey”." });
          router.refresh();
        }}
        className={buttonClass("secondary", "md", "w-fit gap-2")}
      >
        <IconKey size={18} />
        {state.busy ? "Waiting for your device…" : "Add a passkey for this device"}
      </button>
      <p role="status" aria-live="polite" className={state.error ? "text-sm font-medium text-error" : "text-sm text-stone"}>
        {state.error ?? state.msg ?? ""}
      </p>
    </div>
  );
}

export function LinkGoogle() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await customerAuthClient.linkSocial({ provider: "google", callbackURL: "/account/settings" });
        if (res?.error) setBusy(false);
      }}
      className={buttonClass("secondary", "md", "w-fit")}
    >
      {busy ? "Opening Google…" : "Connect Google"}
    </button>
  );
}

export function SignOutButtons() {
  const [busy, setBusy] = useState<null | "here" | "others">(null);
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => {
            setBusy("here");
            await customerAuthClient.signOut();
            forgetDevice();
            // A full page load on purpose: drops every page cached while signed in.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/");
          }}
          className={buttonClass("primary")}
        >
          {busy === "here" ? "Signing out…" : "Sign out"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => {
            setBusy("others");
            const res = await customerAuthClient.revokeOtherSessions();
            setBusy(null);
            setMsg(res?.error ? "That didn't work. Please try again." : "Signed out on every other device.");
          }}
          className={buttonClass("secondary")}
        >
          {busy === "others" ? "Signing out…" : "Sign out on other devices"}
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-sm text-stone">
        {msg}
      </p>
    </div>
  );
}

export function DeleteAccount() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccountAction, {});
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-fit text-sm font-semibold text-error underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink">
        Delete my account
      </button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        forgetDevice();
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3 rounded-2xl border-2 border-error p-5"
    >
      <p className="font-semibold">This deletes your account for good.</p>
      <p className="text-sm text-stone">
        Your sign-in methods, saved addresses, favourites, saved bag and saved prescriptions are removed from it. Your past
        orders stay on our records (we need them for deliveries, returns and accounts) but are no longer linked to an account.
      </p>
      <label htmlFor={id} className="font-medium">
        Type &ldquo;delete&rdquo; to confirm
      </label>
      <input id={id} name="confirm" autoComplete="off" aria-invalid={Boolean(state.error)} aria-describedby={state.error ? `${id}-e` : undefined} className={`${input} max-w-xs`} />
      {state.error && (
        <p id={`${id}-e`} role="alert" className="text-sm font-medium text-error">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center rounded-full bg-error px-5 text-sm font-semibold text-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          {pending ? "Deleting…" : "Delete my account"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("secondary")}>
          Keep my account
        </button>
      </div>
    </form>
  );
}
