import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { Loading, PageTitle, dateTime } from "@/components/admin/ui";
import { db } from "@/db";
import { adminAuditLog } from "@/db/schema";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Audit />
    </Suspense>
  );
}

async function Audit() {
  await requireAdmin();
  const rows = await db.select().from(adminAuditLog).orderBy(desc(adminAuditLog.createdAt)).limit(300);
  return (
    <>
      <PageTitle sub="Latest 300 entries. Nothing in the app can edit or delete these.">Audit log</PageTitle>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-panel">
            <tr>
              <th scope="col" className="p-3 font-medium">When</th>
              <th scope="col" className="p-3 font-medium">Who</th>
              <th scope="col" className="p-3 font-medium">Action</th>
              <th scope="col" className="p-3 font-medium">On</th>
              <th scope="col" className="p-3 font-medium">From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const orderId = r.targetType === "order" ? r.targetId : (r.details?.orderId as string | undefined);
              return (
                <tr key={r.id} className="align-top">
                  <td className="p-3 whitespace-nowrap text-stone">{dateTime.format(r.createdAt)}</td>
                  <td className="p-3">{r.actorEmail}</td>
                  <td className="p-3">
                    <code className="text-xs">{r.action}</code>
                    {r.details && Object.keys(r.details).length > 0 && (
                      <span className="block text-xs text-stone">
                        {Object.entries(r.details)
                          .filter(([k]) => k !== "orderId")
                          .map(([k, v]) => `${k}: ${String(v)}`)
                          .join(" · ")}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {orderId ? (
                      <Link href={`/admin/orders/${orderId}`} className="underline underline-offset-4">order</Link>
                    ) : (
                      <span className="text-stone">{r.targetType ?? "-"}</span>
                    )}
                  </td>
                  <td className="p-3 text-xs text-stone">
                    {r.ipAddress ?? "-"}
                    <span className="block max-w-[16rem] truncate" title={r.userAgent ?? ""}>{r.userAgent ?? ""}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
