"use client";

import { useEffect, useId, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button";
import { IconKey, IconMail } from "@/components/ui/icons";
import { customerAuthClient } from "@/lib/customer-auth-client";

import { markSignedIn } from "./account-store";

const input =
  "min-h-12 w-full rounded-xl border border-ink/25 bg-surface px-4 text-base aria-[invalid=true]:border-2 aria-[invalid=true]:border-error focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

const RESEND_AFTER_S = 30;

function friendly(message: string | undefined, fallback: string) {
  if (!message) return fallback;
  if (/invalid otp|invalid code/i.test(message)) return "That code isn't right. Check the email and try again.";
  if (/expired/i.test(message)) return "That code has expired. Send a new one.";
  if (/too many/i.test(message)) return "Too many tries. Wait a minute, then send a new code.";
  if (/abort|cancel|not allowed|NotAllowed/i.test(message)) return "Cancelled. Try again when you're ready.";
  return fallback;
}

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-center gap-2 font-medium text-error">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.5v.01" />
      </svg>
      {children}
    </p>
  );
}

/**
 * Sign in or create an account in one flow: email → 6-digit code. Plus Google
 * (when set up) and passkeys (for people who added one from their account).
 */
export function SignInForm({ next, google, initialError }: { next: string; google: boolean; initialError?: string }) {
  const ids = { email: useId(), code: useId(), error: useId(), codeHelp: useId() };
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<null | "send" | "verify" | "google" | "passkey">(null);
  const [error, setError] = useState<string | undefined>(initialError);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function done() {
    await markSignedIn();
    // A full page load, not a client navigation: pages prefetched while signed
    // out (e.g. the header's account link) cached a redirect to sign-in.
    window.location.assign(next);
  }

  async function sendCode() {
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return setError("Enter a valid email address.");
    setBusy("send");
    setError(undefined);
    const res = await customerAuthClient.emailOtp.sendVerificationOtp({ email: value, type: "sign-in" });
    setBusy(null);
    if (res.error) return setError(friendly(res.error.message, "We couldn't send a code just now. Please try again in a minute."));
    setEmail(value);
    setStep("code");
    setWait(RESEND_AFTER_S);
  }

  async function verify(code: string) {
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from the email.");
    setBusy("verify");
    setError(undefined);
    const res = await customerAuthClient.signIn.emailOtp({ email, otp: code });
    if (res.error) {
      setBusy(null);
      return setError(friendly(res.error.message, "That code didn't work. Please try again."));
    }
    await done();
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{step === "email" ? "Sign in" : "Check your email"}</h1>
        <p className="text-stone">
          {step === "email" ? (
            "New or returning, it's the same: we'll email you a 6-digit code. No password to remember."
          ) : (
            <>
              We sent a code to <span className="font-semibold text-ink">{email}</span>. It works for 10 minutes.
            </>
          )}
        </p>
      </div>

      {step === "email" ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void sendCode();
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.email} className="font-medium">
              Email
            </label>
            <input
              id={ids.email}
              type="email"
              autoComplete="email webauthn"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? ids.error : undefined}
              className={input}
            />
          </div>
          {error && <ErrorText id={ids.error}>{error}</ErrorText>}
          <button type="submit" disabled={busy !== null} className={buttonClass("primary", "lg", "w-full gap-2")}>
            <IconMail size={20} />
            {busy === "send" ? "Sending your code…" : "Email me a code"}
          </button>
        </form>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void verify(String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, ""));
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.code} className="font-medium">
              6-digit code
            </label>
            <p id={ids.codeHelp} className="text-sm text-stone">
              Not there? Check spam or promotions.
            </p>
            <input
              ref={codeRef}
              id={ids.code}
              name="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9 ]*"
              maxLength={7}
              aria-invalid={Boolean(error)}
              aria-describedby={`${ids.codeHelp}${error ? ` ${ids.error}` : ""}`}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "");
                if (digits.length === 6 && busy === null) void verify(digits);
              }}
              className={`${input} text-center font-display text-2xl tracking-[0.5em]`}
            />
          </div>
          {error && <ErrorText id={ids.error}>{error}</ErrorText>}
          <button type="submit" disabled={busy !== null} className={buttonClass("primary", "lg", "w-full")}>
            {busy === "verify" ? "Signing you in…" : "Sign in"}
          </button>
          <div className="flex flex-wrap justify-between gap-3 text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError(undefined);
              }}
              className="font-semibold underline decoration-accent decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
            >
              Use a different email
            </button>
            <button
              type="button"
              disabled={wait > 0 || busy !== null}
              onClick={() => void sendCode()}
              className="font-semibold underline decoration-accent decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink disabled:no-underline disabled:opacity-60"
            >
              {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
            </button>
          </div>
        </form>
      )}

      {step === "email" && (
        <>
          <div className="flex items-center gap-3 text-sm text-stone" aria-hidden="true">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
          <div className="flex flex-col gap-3">
            {google && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={async () => {
                  setBusy("google");
                  setError(undefined);
                  const res = await customerAuthClient.signIn.social({
                    provider: "google",
                    callbackURL: next,
                    errorCallbackURL: `/account/sign-in?error=google&next=${encodeURIComponent(next)}`,
                  });
                  if (res.error) {
                    setBusy(null);
                    setError("Signing in with Google didn't work. Please try again, or use an email code.");
                  }
                }}
                className={buttonClass("secondary", "lg", "w-full gap-3")}
              >
                <GoogleMark />
                {busy === "google" ? "Opening Google…" : "Continue with Google"}
              </button>
            )}
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy("passkey");
                setError(undefined);
                const res = await customerAuthClient.signIn.passkey();
                if (res?.error) {
                  setBusy(null);
                  return setError(friendly(res.error.message, "No passkey found for this site on this device. Use an email code, then add a passkey from your account."));
                }
                await done();
              }}
              className={buttonClass("secondary", "lg", "w-full gap-3")}
            >
              <IconKey size={20} />
              {busy === "passkey" ? "Waiting for your device…" : "Sign in with a passkey"}
            </button>
          </div>
          <p className="text-sm text-stone">
            We use your email to sign you in and send updates about your orders. Your camera video from try-on never leaves your device.
          </p>
        </>
      )}
    </div>
  );
}

/** Google's "G" in its official colours, as Google's sign-in guidelines ask. */
function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.6 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
