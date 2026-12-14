import type { Metadata } from "next";
import { Suspense } from "react";

import { NewsletterConfirm } from "@/components/site/newsletter-confirm";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Confirm your sign-up", robots: { index: false, follow: false } };

export default function Page({ searchParams }: PageProps<"/newsletter/confirm">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-16 sm:py-24">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Confirm your sign-up</h1>
      <Suspense fallback={<FormSkeleton label="Loading" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/newsletter/confirm">["searchParams"] }) {
  const p = await searchParams;
  const email = typeof p.email === "string" ? p.email : "";
  const token = typeof p.token === "string" ? p.token : "";
  return (
    <>
      <p className="text-lg text-stone">
        Confirm that you&apos;d like the Eyesthetics newsletter at <span className="font-semibold text-ink">{email || "your address"}</span>.
      </p>
      <NewsletterConfirm purpose="confirm" email={email} token={token} />
    </>
  );
}
