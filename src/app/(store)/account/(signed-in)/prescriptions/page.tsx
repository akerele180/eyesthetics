import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgetPrescriptionButton } from "@/components/account/forget-prescription-button";
import { AccountTitle, Empty, dateShort } from "@/components/account/ui";
import { IconCheck, IconDocument, IconLock } from "@/components/ui/icons";
import { listSavedPrescriptions } from "@/lib/account/prescriptions";
import { requireCustomer } from "@/lib/account/session";
import { orderNumberLabel } from "@/lib/commerce/order-email";
import { AccountSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Prescriptions" };

export default function PrescriptionsPage() {
  return (
    <Suspense fallback={<AccountSkeleton label="Loading your prescriptions" />}>
      <Prescriptions />
    </Suspense>
  );
}

const STATUS = {
  submitted: "Being checked",
  approved: "Checked and used",
  rejected: "Couldn't be used",
} as const;

const KIND = (mime: string) => (mime === "application/pdf" ? "PDF" : "Photo");

async function Prescriptions() {
  const { user } = await requireCustomer("/account/prescriptions");
  const saved = await listSavedPrescriptions(user.id);
  return (
    <div className="flex flex-col gap-8">
      <AccountTitle sub="Prescriptions you chose to keep, so you can send one with a future order in a tap.">Prescriptions</AccountTitle>
      <p className="flex items-start gap-3 rounded-2xl bg-panel p-4 text-sm">
        <IconLock size={20} className="mt-0.5 shrink-0 text-brand" />
        <span>
          Encrypted as soon as they arrive. Only the people who check prescriptions can open them, and every time they do is
          recorded. To keep your health data safe, the files can&apos;t be opened from here.
        </span>
      </p>
      {saved.length === 0 ? (
        <Empty title="No saved prescriptions">
          When you send a prescription for an order while signed in, tick &ldquo;Save it to my account&rdquo; to reuse it next time.
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {saved.map((p) => {
            const label = `${KIND(p.mimeType)} sent ${dateShort.format(p.createdAt)}`;
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-line p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-panel text-brand">
                    <IconDocument size={20} />
                  </span>
                  <div>
                    <p className="font-semibold">{label}</p>
                    <p className="flex items-center gap-1.5 text-sm text-stone">
                      {p.status === "approved" && <IconCheck size={16} className="text-brand" />}
                      {STATUS[p.status]} · with order {orderNumberLabel(p.order.number)}
                    </p>
                    {p.status === "rejected" && p.reviewNote && <p className="mt-1 text-sm">{p.reviewNote}</p>}
                  </div>
                </div>
                <ForgetPrescriptionButton id={p.id} label={label} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
