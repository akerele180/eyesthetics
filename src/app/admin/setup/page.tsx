import type { Metadata } from "next";
import { Suspense } from "react";

import { PasskeySetup } from "@/components/admin/passkey-buttons";
import { findValidInvite } from "@/lib/admin/invites";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Set up your sign-in" };

export default function SetupPage({ searchParams }: PageProps<"/admin/setup">) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <h1 className="font-display text-4xl tracking-tight">Set up your sign-in</h1>
      <Suspense fallback={<FormSkeleton label="Checking your invite" />}>
        <Invite searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Invite({ searchParams }: { searchParams: PageProps<"/admin/setup">["searchParams"] }) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  const invite = token ? await findValidInvite(token) : null;
  if (!invite) {
    return (
      <p role="alert" className="text-stone">
        This invite link is invalid, already used or expired. Ask an admin for a new one.
      </p>
    );
  }
  return (
    <>
      <p className="text-stone">
        Welcome, {invite.user.name}. You&apos;ll sign in with a passkey: your device&apos;s Face ID, fingerprint
        or PIN, with nothing to remember or type. This link works once.
      </p>
      <PasskeySetup token={token} />
      <p className="text-sm text-stone">
        Afterwards, add a passkey on your other devices from the Team page, so losing one device doesn&apos;t lock you
        out.
      </p>
    </>
  );
}
