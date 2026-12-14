import type { Metadata } from "next";

import { PasskeySignIn } from "@/components/admin/passkey-buttons";
import { LogoMark } from "@/components/brand/logo";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in" };

/** Passkeys only work on the address they were made for (BETTER_AUTH_URL). */
const ADMIN_ORIGIN = (process.env.BETTER_AUTH_URL ?? SITE_URL).replace(/\/$/, "");

export default function SignInPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <LogoMark className="h-10 w-auto self-start text-brand" />
      <h1 className="font-display text-4xl tracking-tight">Sign in</h1>
      <p className="text-stone">
        Use the passkey on your phone or computer: Face ID, fingerprint or your device PIN. New here? Ask an admin
        for an invite link.
      </p>
      <PasskeySignIn adminOrigin={ADMIN_ORIGIN} />
    </div>
  );
}
