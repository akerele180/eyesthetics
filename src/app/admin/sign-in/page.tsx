import type { Metadata } from "next";

import { PasskeySignIn } from "@/components/admin/passkey-buttons";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <h1 className="font-display text-4xl tracking-tight">Sign in</h1>
      <p className="text-stone">
        Use the passkey on your phone or computer: Face ID, fingerprint or your device PIN. New here? Ask an admin
        for an invite link.
      </p>
      <PasskeySignIn />
    </div>
  );
}
