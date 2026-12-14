import type { Metadata } from "next";
import { Suspense } from "react";

import { NewsletterConfirm } from "@/components/site/newsletter-confirm";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default function Page({ searchParams }: PageProps<"/newsletter/unsubscribe">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-16 sm:py-24">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Unsubscribe</h1>
      <Suspense fallback={<FormSkeleton label="Loading" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/newsletter/unsubscribe">["searchParams"] }) {
  const p = await searchParams;
  const email = typeof p.email === "string" ? p.email : "";
  const token = typeof p.token === "string" ? p.token : "";
  return (
    <>
      <p className="text-lg text-stone">
        Stop the Eyesthetics newsletter going to <span className="font-semibold text-ink">{email || "your address"}</span>.
      </p>
      <NewsletterConfirm purpose="unsubscribe" email={email} token={token} />
    </>
  );
}
