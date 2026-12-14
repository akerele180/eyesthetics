"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { buttonClass } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { ACCEPT_ATTR, MAX_PRESCRIPTION_BYTES } from "@/lib/prescriptions/files";
import { shrinkPhoto } from "@/lib/prescriptions/shrink-image";

type State =
  | { status: "idle"; error?: string }
  | { status: "preparing" }
  | { status: "sending"; sent: number; total: number }
  | { status: "done" };

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes < 1024 * 1024 ? 2 : 1)} MB`;

/**
 * Upload a prescription for a paid order (to /api/prescriptions/upload).
 * Shows real progress (XHR upload events; fetch can't report them), can be
 * cancelled, shrinks big photos first, and confirms the moment the server has
 * it, before the page refreshes its list. `canSave`: the signed-in owner of the
 * order, who may also keep it in their account (a separate consent).
 */
export function PrescriptionUpload({ reference, hasPrevious, canSave = false }: { reference: string; hasPrevious: boolean; canSave?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "idle" });
  const [refreshing, startRefresh] = useTransition();
  const xhr = useRef<XMLHttpRequest | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const ids = { file: useId(), note: useId(), consent: useId(), save: useId(), error: useId(), help: useId(), progress: useId() };
  const error = state.status === "idle" ? state.error : undefined;
  const busy = state.status === "preparing" || state.status === "sending";

  useEffect(() => () => xhr.current?.abort(), []);
  useEffect(() => {
    if (state.status === "done") doneRef.current?.focus();
  }, [state.status]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const picked = form.get("file");
    if (!(picked instanceof File) || picked.size === 0) return setState({ status: "idle", error: "Choose a photo or PDF of your prescription." });
    if (form.get("consent") !== "yes") return setState({ status: "idle", error: "Please tick the box to agree to us storing your prescription." });

    setState({ status: "preparing" });
    const file = await shrinkPhoto(picked);
    if (file.size > MAX_PRESCRIPTION_BYTES) return setState({ status: "idle", error: "That file is too large. The limit is 10 MB." });
    form.set("file", file);
    form.set("reference", reference);
    setState({ status: "sending", sent: 0, total: file.size });

    const req = new XMLHttpRequest();
    xhr.current = req;
    req.open("POST", "/api/prescriptions/upload");
    req.responseType = "json";
    req.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setState({ status: "sending", sent: Math.min(ev.loaded, file.size), total: file.size });
    };
    req.onload = () => {
      xhr.current = null;
      const body = (req.response ?? {}) as { error?: string };
      if (req.status < 200 || req.status >= 300) return setState({ status: "idle", error: body.error ?? "The upload didn't work. Please try again." });
      setState({ status: "done" });
      formEl.reset();
      // Update the list above in the background; the confirmation is already showing.
      startRefresh(() => router.refresh());
    };
    req.onerror = () => {
      xhr.current = null;
      setState({ status: "idle", error: "The connection dropped. Check your internet and try again." });
    };
    req.onabort = () => {
      xhr.current = null;
      setState({ status: "idle", error: "Upload cancelled. Nothing was sent." });
    };
    req.send(form);
  }

  if (state.status === "done") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="flex items-start gap-3 rounded-2xl bg-panel p-5 focus-visible:outline-2 focus-visible:outline-ink">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-surface">
          <IconCheck size={18} />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-semibold">{refreshing ? "Received, thank you. It's encrypted and with us." : "Got another page or a clearer photo?"}</p>
          <p className="text-sm text-stone">{refreshing ? "Updating your order…" : "You can add more files to this order."}</p>
          {!refreshing && (
            <button type="button" onClick={() => setState({ status: "idle" })} className="mt-1 w-fit text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink">
              Send another file
            </button>
          )}
        </div>
      </div>
    );
  }

  const pct = state.status === "sending" && state.total ? Math.round((state.sent / state.total) * 100) : 0;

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
          aria-describedby={`${ids.help}${error ? ` ${ids.error}` : ""}`}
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
      {error && (
        <p id={ids.error} role="alert" className="flex items-center gap-2 font-medium text-error">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.5v.01" />
          </svg>
          {error}
        </p>
      )}
      {busy ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-panel p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p id={ids.progress} className="font-semibold">
              {state.status === "preparing" ? "Getting your file ready…" : pct < 100 ? "Sending securely…" : "Encrypting and saving…"}
            </p>
            {state.status === "sending" && <p className="text-sm font-semibold tabular-nums">{pct}%</p>}
          </div>
          <div
            role="progressbar"
            aria-labelledby={ids.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={state.status === "sending" ? pct : undefined}
            aria-valuetext={state.status === "sending" ? `${pct}%, ${mb(state.sent)} of ${mb(state.total)}` : "Preparing"}
            className="h-2 overflow-hidden rounded-full bg-ink/10"
          >
            <div
              className={`h-full rounded-full bg-brand transition-[width] duration-300 ease-out ${state.status === "preparing" || pct >= 100 ? "w-1/3 motion-safe:animate-[indeterminate_1.2s_ease-in-out_infinite]" : ""}`}
              style={state.status === "sending" && pct < 100 ? { width: `${Math.max(3, pct)}%` } : undefined}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-stone">
            <span>{state.status === "sending" ? `${mb(state.sent)} of ${mb(state.total)}. Keep this page open.` : "Making large photos quicker to send."}</span>
            {state.status === "sending" && pct < 100 && (
              <button type="button" onClick={() => xhr.current?.abort()} className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ink">
                Cancel
              </button>
            )}
          </div>
        </div>
      ) : (
        <button type="submit" className={buttonClass("primary", "lg", "w-full sm:w-fit")}>
          Send prescription
        </button>
      )}
    </form>
  );
}
