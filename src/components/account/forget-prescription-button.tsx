"use client";

import { useState } from "react";

import { forgetPrescriptionAction } from "@/app/(store)/account/actions";

export function ForgetPrescriptionButton({ id, label }: { id: string; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm("Remove this prescription from your account? You won't be able to reuse it. The copy sent with its order stays with that order.")) return;
        setBusy(true);
        await forgetPrescriptionAction(id);
        setBusy(false);
      }}
      className="text-sm font-semibold text-error underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
    >
      {busy ? "Removing…" : "Remove from my account"}
      <span className="sr-only">: {label}</span>
    </button>
  );
}
