"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { buttonClass } from "@/components/ui/button";
import { ACCEPT_ATTR, MAX_PRESCRIPTION_BYTES } from "@/lib/prescriptions/files";

/** Upload a prescription for a paid order. Sends to /api/prescriptions/upload. */
/** `canSave`: the signed-in owner of the order, who may also keep it in their account (a separate consent). */
export function PrescriptionUpload({ reference, hasPrevious, canSave = false }: { reference: string; hasPrevious: boolean; canSave?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<{ status: "idle" | "sending" | "done"; error?: string }>({ status: "idle" });
  const ids = { file: useId(), note: useId(), consent: useId(), save: useId(), error: useId(), help: useId() };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return setState({ status: "idle", error: "Choose a photo or PDF of your prescription." });
    if (file.size > MAX_PRESCRIPTION_BYTES) return setState({ status: "idle", error: "That file is too large. The limit is 10 MB." });
    if (form.get("consent") !== "yes") return setState({ status: "idle", error: "Please tick the box to agree to us storing your prescription." });
    form.set("reference", reference);
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/prescriptions/upload", { method: "POST", body: form });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setState({ status: "idle", error: json.error ?? "The upload didn't work. Please try again." });
      setState({ status: "done" });
      formEl.reset();
      router.refresh();
    } catch {
      setState({ status: "idle", error: "No connection. Check your internet and try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.file} className="font-medium">
          {hasPrevious ? "Send another photo or file" : "Photo or PDF of your prescription"}
        </label>
        <p id={ids.help} className="text-sm text-stone">
          A clear photo of the whole page works best: flat, in good light, with the numbers sharp. A prescription
          from the last two years. JPG, PNG, HEIC or PDF, up to 10 MB.
        </p>
        <input
          id={ids.file}
          name="file"
          type="file"
          accept={ACCEPT_ATTR}
          required
          aria-describedby={`${ids.help}${state.error ? ` ${ids.error}` : ""}`}
          className="rounded-xl border border-ink/25 bg-surface p-3 file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:font-medium file:text-surface"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.note} className="font-medium">
          Anything we should know? (optional)
        </label>
        <textarea
          id={ids.note}
          name="note"
          rows={2}
          maxLength={500}
          placeholder="For example, your PD (pupillary distance) if it isn't on the prescription"
          className="rounded-xl border border-ink/25 bg-surface p-3"
        />
      </div>
      <label htmlFor={ids.consent} className="flex items-start gap-3">
        <input id={ids.consent} name="consent" type="checkbox" value="yes" required className="mt-1 size-5 accent-[var(--color-ink)]" />
        <span className="text-sm">
          I agree that Eyesthetics stores my prescription, encrypted, to make my lenses, and that only the people who
          check prescriptions can see it.
        </span>
      </label>
      {canSave && (
        <label htmlFor={ids.save} className="flex items-start gap-3">
          <input id={ids.save} name="save" type="checkbox" value="yes" className="mt-1 size-5 accent-[var(--color-ink)]" />
          <span className="text-sm">
            Also save it to my account, so I can reuse it on a future order. (Optional. You can remove it from your account at
            any time.)
          </span>
        </label>
      )}
      {state.error && (
        <p id={ids.error} role="alert" className="flex items-center gap-2 font-medium text-error">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.5v.01" />
          </svg>
          {state.error}
        </p>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {state.status === "sending" ? "Uploading" : state.status === "done" ? "Uploaded" : ""}
      </p>
      <button type="submit" disabled={state.status === "sending"} className={buttonClass("primary", "lg", "w-full sm:w-fit")}>
        {state.status === "sending" ? "Sending securely…" : "Send prescription"}
      </button>
    </form>
  );
}
