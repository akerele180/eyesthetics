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
    // grid-cols-1 (minmax(0, 1fr)) and min-w-0: without them the scrolling
    // section links stretch the column, and the page, past the phone's width.
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:py-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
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
