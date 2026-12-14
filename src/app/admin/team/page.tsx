import { asc, desc, eq, max } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";

import { InviteAdminForm } from "@/components/admin/forms";
import { AddPasskeyButton } from "@/components/admin/passkey-buttons";
import { Loading, PageTitle, dateTime } from "@/components/admin/ui";
import { db } from "@/db";
import { adminAuditLog, adminPasskeys, adminUsers } from "@/db/schema";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage({ searchParams }: PageProps<"/admin/team">) {
  return (
    <Suspense fallback={<Loading />}>
      <Team searchParams={searchParams} />
    </Suspense>
  );
}

async function Team({ searchParams }: { searchParams: PageProps<"/admin/team">["searchParams"] }) {
  const admin = await requireAdmin();
  const welcome = (await searchParams).welcome === "1";
  const users = await db.query.adminUsers.findMany({ orderBy: asc(adminUsers.createdAt) });
  const keys = await db.select().from(adminPasskeys).orderBy(desc(adminPasskeys.createdAt));
  const lastSignIns = await db
    .select({ actorId: adminAuditLog.actorId, at: max(adminAuditLog.createdAt) })
    .from(adminAuditLog)
    .where(eq(adminAuditLog.action, "auth.sign_in"))
    .groupBy(adminAuditLog.actorId);

  return (
    <>
      <PageTitle sub="Everyone here has the same access. Every action is recorded against the person who did it.">Team</PageTitle>
      {welcome && (
        <p role="status" className="mb-8 rounded-2xl bg-tint-sky p-4">
          You&apos;re set up and signed in. Add a passkey on your other devices too (sign in there, then use the button
          below), so losing one device doesn&apos;t lock you out.
        </p>
      )}
      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="people-h">
          <h2 id="people-h" className="font-display text-2xl">Admins</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {users.map((u) => {
              const theirKeys = keys.filter((k) => k.userId === u.id);
              const last = lastSignIns.find((s) => s.actorId === u.id)?.at;
              return (
                <li key={u.id} className="rounded-2xl border border-line p-4">
                  <p className="font-medium">
                    {u.name} {u.id === admin.user.id && <span className="text-sm font-normal text-stone">(you)</span>}
                  </p>
                  <p className="text-sm text-stone">{u.email}</p>
                  <p className="mt-2 text-sm">
                    {theirKeys.length === 0
                      ? "No passkey yet (invite not used)."
                      : `Passkeys: ${theirKeys.map((k) => k.name ?? "Unnamed device").join(", ")}`}
                  </p>
                  <p className="text-sm text-stone">Last sign-in: {last ? dateTime.format(last) : "never"}</p>
                </li>
              );
            })}
          </ul>
          <div className="mt-6">
            <AddPasskeyButton />
          </div>
        </section>
        <section aria-labelledby="invite-h" className="self-start rounded-2xl bg-panel p-5">
          <h2 id="invite-h" className="font-display text-2xl">Invite an admin</h2>
          <p className="mt-1 mb-4 text-sm text-stone">
            Creates a one-time link (24 hours) that sets up their passkey. Also use it to get back in after losing all
            your devices.
          </p>
          <InviteAdminForm />
        </section>
      </div>
    </>
  );
}
