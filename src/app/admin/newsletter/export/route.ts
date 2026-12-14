/** CSV of confirmed subscribers, for whichever tool sends the newsletter. Admins only; every download is audit-logged. */

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { recordAudit, requestMeta } from "@/lib/admin/audit";
import { getAdmin } from "@/lib/admin/session";
import { newsletterLink } from "@/lib/newsletter";
import { SITE_URL } from "@/lib/site";

const csv = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return new Response("Not signed in.", { status: 401 });

  const rows = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.status, "confirmed"))
    .orderBy(asc(newsletterSubscribers.confirmedAt));

  const origin = (process.env.NEXT_PUBLIC_SITE_URL ? SITE_URL : process.env.BETTER_AUTH_URL ?? SITE_URL).replace(/\/$/, "");
  const lines = [
    "email,confirmed_at,source,unsubscribe_url",
    ...rows.map((r) => [r.email, r.confirmedAt?.toISOString() ?? "", r.source ?? "", newsletterLink(origin, r.email, "unsubscribe")].map(csv).join(",")),
  ];

  const meta = await requestMeta();
  await recordAudit({ actor: admin.actor, action: "newsletter.export", details: { count: rows.length }, ...meta });

  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="eyesthetics-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
