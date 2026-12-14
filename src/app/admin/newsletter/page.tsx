import { count, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, Loading, PageTitle, dateTime } from "@/components/admin/ui";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Newsletter" };

export default function NewsletterAdmin() {
  return (
    <Suspense fallback={<Loading />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireAdmin();
  const byStatus = await db.select({ status: newsletterSubscribers.status, n: count() }).from(newsletterSubscribers).groupBy(newsletterSubscribers.status);
  const n = (s: string) => byStatus.find((r) => r.status === s)?.n ?? 0;
  const [latest] = await db
    .select({ at: newsletterSubscribers.confirmedAt })
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.status, "confirmed"))
    .orderBy(desc(newsletterSubscribers.confirmedAt))
    .limit(1);

  return (
    <>
      <PageTitle sub="People confirm by email before they count (double opt-in). Send newsletters only to confirmed subscribers, and include an unsubscribe link in each.">
        Newsletter
      </PageTitle>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card title="Confirmed">{n("confirmed")}</Card>
        <Card title="Waiting to confirm">{n("pending")}</Card>
        <Card title="Unsubscribed">{n("unsubscribed")}</Card>
      </div>
      <p className="mt-4 text-sm text-stone">{latest?.at ? `Latest confirmation ${dateTime.format(latest.at)}.` : "No confirmations yet."}</p>
      <div className="mt-8 flex flex-col gap-2">
        <a
          href="/admin/newsletter/export"
          className="inline-flex min-h-11 w-fit items-center rounded-full bg-brand px-5 text-sm font-semibold text-surface hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Download confirmed subscribers (CSV)
        </a>
        <p className="text-sm text-stone">Each download is recorded in the audit log. Unsubscribe links for each address are included.</p>
      </div>
    </>
  );
}
