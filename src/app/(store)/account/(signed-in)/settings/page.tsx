import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";

import { DeleteAccount, LinkGoogle, NameForm, Passkeys, SignOutButtons } from "@/components/account/settings-controls";
import { AccountTitle } from "@/components/account/ui";
import { IconCheck } from "@/components/ui/icons";
import { db } from "@/db";
import { customerAccounts, customerPasskeys } from "@/db/schema";
import { requireCustomer } from "@/lib/account/session";
import { googleSignInEnabled } from "@/lib/customer-auth";
import { AccountSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<AccountSkeleton label="Loading your settings" />}>
      <Settings />
    </Suspense>
  );
}

function Section({ title, children, sub }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-8">
      <div>
        <h2 className="font-display text-2xl">{title}</h2>
        {sub && <p className="mt-1 max-w-prose text-sm text-stone">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

async function Settings() {
  const { user } = await requireCustomer("/account/settings");
  const [passkeys, accounts] = await Promise.all([
    db.select({ id: customerPasskeys.id, name: customerPasskeys.name, createdAt: customerPasskeys.createdAt }).from(customerPasskeys).where(eq(customerPasskeys.userId, user.id)),
    db.select({ providerId: customerAccounts.providerId }).from(customerAccounts).where(eq(customerAccounts.userId, user.id)),
  ]);
  const hasGoogle = accounts.some((a) => a.providerId === "google");

  return (
    <div className="flex flex-col gap-8">
      <AccountTitle>Settings</AccountTitle>

      <Section title="Your details">
        <NameForm name={user.name ?? ""} />
        <div>
          <p className="font-medium">Email</p>
          <p className="text-stone">{user.email}</p>
          <p className="mt-1 text-sm text-stone">Sign-in codes, receipts and order updates go here.</p>
        </div>
      </Section>

      <Section title="Ways to sign in" sub="An email code always works. Add a passkey to sign in with Face ID, your fingerprint or your screen lock instead.">
        <Passkeys passkeys={passkeys.map((p) => ({ ...p, createdAt: p.createdAt?.toISOString() ?? null }))} />
        {googleSignInEnabled() &&
          (hasGoogle ? (
            <p className="flex items-center gap-2 text-sm font-medium">
              <IconCheck size={18} className="text-brand" />
              Google is connected
            </p>
          ) : (
            <LinkGoogle />
          ))}
      </Section>

      <Section title="Signing out" sub="Signing out also clears your favourites and bag from this device. They stay in your account.">
        <SignOutButtons />
      </Section>

      <Section title="Delete account">
        <DeleteAccount />
      </Section>
    </div>
  );
}
