import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Eyesthetics admin" },
  robots: { index: false, follow: false },
};

/** Admin chrome: plain and functional. Each page checks the session itself. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-surface">
      <header className="border-b border-line bg-ink text-surface">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4">
          <Link
            href="/admin"
            aria-label="Eyesthetics admin home"
            className="flex items-center gap-3 rounded-lg text-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-surface"
          >
            <Logo className="h-6 w-auto" />
            <span className="rounded-full bg-surface/15 px-2.5 py-0.5 text-xs font-semibold tracking-[0.14em] uppercase ring-1 ring-surface/25">
              Admin
            </span>
          </Link>
          <Suspense fallback={null}>
            <AdminNav />
          </Suspense>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
