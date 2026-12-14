import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SignInForm } from "@/components/account/sign-in-form";
import { LogoMark } from "@/components/brand/logo";
import { safeNext } from "@/lib/account/next-path";
import { getCustomer } from "@/lib/account/session";
import { googleSignInEnabled } from "@/lib/customer-auth";
import { FormSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to see your orders, saved details and favourites.",
  robots: { index: false, follow: false },
};

const BENEFITS = [
  "Every order and its progress in one place",
  "Checkout filled in with your saved details",
  "Favourites and your bag on all your devices",
  "Reuse a saved prescription on your next pair",
];

export default function SignInPage({ searchParams }: PageProps<"/account/sign-in">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:py-16 lg:grid-cols-[1fr_1.05fr] lg:items-center">
      <div className="relative hidden overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-hero-from via-brand to-hero-to p-10 text-surface lg:block">
        <div aria-hidden="true" className="absolute -right-24 -bottom-24 size-96 rounded-full bg-accent/25 blur-3xl" />
        <LogoMark className="relative h-12 w-auto text-surface/90" />
        <p className="relative mt-10 font-display text-4xl leading-tight">Your pairs, your details, your picks.</p>
        <ul className="relative mt-8 flex flex-col gap-3 text-surface/90">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              {b}
            </li>
          ))}
        </ul>
        <p className="relative mt-10 text-sm text-surface/75">No passwords. Guests can still check out without an account.</p>
      </div>
      <div className="mx-auto w-full max-w-md">
        <Suspense fallback={<FormSkeleton label="Loading sign-in" />}>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function SignIn({ searchParams }: { searchParams: PageProps<"/account/sign-in">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCustomer()) redirect(next);
  const error = typeof params.error === "string" ? "Signing in with Google didn't work. Please try again, or use an email code." : undefined;
  return (
    <>
      {params.deleted === "1" && (
        <p role="status" className="mb-6 rounded-2xl bg-panel p-4 font-medium">
          Your account has been deleted.
        </p>
      )}
      <SignInForm next={next} google={googleSignInEnabled()} initialError={error} />
    </>
  );
}
