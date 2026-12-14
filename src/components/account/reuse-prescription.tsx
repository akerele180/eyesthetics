"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { reusePrescriptionAction } from "@/app/(store)/account/actions";
import { buttonClass } from "@/components/ui/button";
import { IconCheck, IconDocument } from "@/components/ui/icons";

/** Send one of the shopper's saved prescriptions with this order (we still check it). */
export function ReusePrescription({ reference, saved }: { reference: string; saved: { id: string; label: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [, startRefresh] = useTransition();
  if (sent) {
    return (
      <p role="status" className="flex items-center gap-3 rounded-2xl bg-panel p-5 font-semibold">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-surface">
          <IconCheck size={18} />
        </span>
        Sent with this order. Updating…
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-panel p-5">
      <p className="font-semibold">Use a prescription saved in your account</p>
      <ul className="flex flex-col gap-2">
        {saved.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm">
              <IconDocument size={18} className="text-brand" />
              {s.label}
            </span>
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy(s.id);
                setError("");
                const res = await reusePrescriptionAction(s.id, reference).catch(() => ({ error: "That didn't work. Please try again." }));
                setBusy(null);
                if (res.error) return setError(res.error);
                setSent(true);
                startRefresh(() => router.refresh());
              }}
              className={buttonClass("primary", "md")}
            >
              {busy === s.id ? "Sending…" : "Use this one"}
              <span className="sr-only">: {s.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-stone">We&apos;ll check it again for this order, in case anything has changed.</p>
      {error && (
        <p role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
