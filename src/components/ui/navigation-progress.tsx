"use client";

import { useLinkStatus } from "next/link";
import { useEffect, useSyncExternalStore } from "react";

/**
 * A thin bar along the top of the screen while a page change is waiting on the
 * network (slow connections, links tapped before their prefetch finished).
 *
 * - Driven by Next's own pending signal (`useLinkStatus` inside every `Link`
 *   from `@/components/ui/link`), plus `useNavigationPending` for the few
 *   navigations started in code. No router patching, no package.
 * - Prefetched pages open instantly and never report pending, so the bar only
 *   shows when someone is actually waiting; it also waits 150 ms (in CSS)
 *   before appearing, so quick changes don't flicker.
 * - Decorative: hidden from screen readers (pages announce their own skeletons).
 *   Under reduced motion it fades in and holds still instead of creeping.
 */

type Phase = "idle" | "loading" | "finishing";

/** Bars that appeared get a short "complete" sweep; ones that never showed just vanish. */
const SHOW_DELAY_MS = 150;
const FINISH_MS = 300;

let pending = 0;
let phase: Phase = "idle";
let startedAt = 0;
let finishTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function setPhase(next: Phase) {
  if (phase === next) return;
  phase = next;
  listeners.forEach((l) => l());
}

function begin() {
  pending += 1;
  if (pending > 1) return;
  clearTimeout(finishTimer);
  startedAt = performance.now();
  // A fresh bar for each wait, even straight after a finishing sweep.
  if (phase === "finishing") setPhase("idle");
  setPhase("loading");
}

function end() {
  pending = Math.max(0, pending - 1);
  if (pending > 0 || phase !== "loading") return;
  if (performance.now() - startedAt < SHOW_DELAY_MS) return setPhase("idle");
  setPhase("finishing");
  finishTimer = setTimeout(() => setPhase("idle"), FINISH_MS);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Report a navigation started in code, e.g. `startTransition(() => router.push(...))`. */
export function useNavigationPending(isPending: boolean) {
  useEffect(() => {
    if (!isPending) return;
    begin();
    return end;
  }, [isPending]);
}

/** Rendered inside each shared `Link`; renders nothing. */
export function LinkPendingReporter() {
  useNavigationPending(useLinkStatus().pending);
  return null;
}

/** Mounted once, in the root layout. */
export function NavigationProgress() {
  const current = useSyncExternalStore(subscribe, () => phase, () => "idle" as Phase);
  if (current === "idle") return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
      <div
        className={`h-full rounded-r-full bg-accent shadow-[0_0_8px_var(--color-accent)] ${current === "loading" ? "nav-progress-loading" : "nav-progress-finishing"}`}
      />
    </div>
  );
}
