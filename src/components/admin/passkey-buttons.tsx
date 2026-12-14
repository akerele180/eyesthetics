"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { buttonClass } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

function friendly(message: string | undefined) {
  if (!message) return "That didn't work. Please try again.";
  if (/abort|cancel|not allowed|NotAllowed/i.test(message)) return "Cancelled. Try again when you're ready.";
  return message;
}

/**
 * Sign in with a passkey (Face ID, fingerprint or device PIN). Passkeys belong
 * to one web address (BETTER_AUTH_URL); on any other address the browser
 * can't offer them, so say so and link to the right one.
 */
export function PasskeySignIn({ adminOrigin }: { adminOrigin: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrongHost = useSyncExternalStore(
    () => () => {},
    () => window.location.origin !== adminOrigin,
    () => false,
  );
  if (wrongHost) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-2xl border-2 border-error p-5">
        <p className="font-semibold">Admin passkeys don&apos;t work on this address.</p>
        <p className="text-sm text-stone">
          They&apos;re tied to <span className="font-semibold text-ink">{adminOrigin}</span> (the BETTER_AUTH_URL setting). Open
          the admin there. If that&apos;s an ngrok address, start the tunnel first with <code>ngrok http 3000</code>.
        </p>
        <a href={`${adminOrigin}/admin/sign-in`} className={buttonClass("primary", "md", "w-fit")}>
          Go to the admin sign-in
        </a>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const res = await authClient.signIn.passkey();
          setBusy(false);
          if (res?.error) return setError(friendly(res.error.message));
          router.replace("/admin");
          router.refresh();
        }}
        className={buttonClass("primary", "lg", "w-full")}
      >
        {busy ? "Waiting for your passkey…" : "Sign in with a passkey"}
      </button>
      {error && (
        <p role="alert" className="font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** First passkey from a one-time invite link; signs the person in when done. */
export function PasskeySetup({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const res = await authClient.passkey.addPasskey({ context: token, createSession: true, name: deviceName() });
          setBusy(false);
          if (res?.error) return setError(friendly(res.error.message));
          router.replace("/admin/team?welcome=1");
          router.refresh();
        }}
        className={buttonClass("primary", "lg", "w-full")}
      >
        {busy ? "Waiting for your device…" : "Create my passkey"}
      </button>
      {error && (
        <p role="alert" className="font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Add a passkey for the device you're on (for signed-in admins). */
export function AddPasskeyButton() {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; msg?: string; error?: string }>({ busy: false });
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={state.busy}
        onClick={async () => {
          setState({ busy: true });
          const res = await authClient.passkey.addPasskey({ name: deviceName() });
          if (res?.error) return setState({ busy: false, error: friendly(res.error.message) });
          setState({ busy: false, msg: "Passkey added for this device." });
          router.refresh();
        }}
        className={buttonClass("secondary", "md", "w-fit")}
      >
        {state.busy ? "Waiting for your device…" : "Add a passkey for this device"}
      </button>
      <p role="status" aria-live="polite" className={state.error ? "font-medium text-error" : "text-sm text-stone"}>
        {state.error ?? state.msg ?? ""}
      </p>
    </div>
  );
}

/** A readable label for the passkey list, e.g. "iPhone · Safari". */
function deviceName() {
  const ua = navigator.userAgent;
  const device = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Device";
  const browser = /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /Firefox/.test(ua) ? "Firefox" : /Edg/.test(ua) ? "Edge" : "Browser";
  return `${device} · ${browser}`;
}
