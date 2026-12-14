import type { Metadata } from "next";
import { Suspense } from "react";

import { AccountNav } from "@/components/account/account-nav";
import { AccountSync } from "@/components/account/account-sync";
import { getCustomer } from "@/lib/account/session";

export const metadata: Metadata = {
  title: { default: "Your account", template: "%s · Your account · Eyesthetics" },
  robots: { index: false, follow: false },
};

/** Account chrome. Each page checks the session itself (Proxy only does a quick cookie redirect). */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:py-12 lg:grid-cols-[15rem_1fr] lg:gap-14">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <AccountNav />
      </aside>
      <div className="min-w-0">{children}</div>
      <Suspense fallback={null}>
        <ConfirmDevice />
      </Suspense>
    </div>
  );
}

/** First visit on this device after signing in (e.g. back from Google): sync favourites and bag. */
async function ConfirmDevice() {
  return (await getCustomer()) ? <AccountSync justSignedIn /> : null;
}
