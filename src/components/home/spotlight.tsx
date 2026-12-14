"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

import { IconPlus } from "@/components/ui/icons";

export type Hotspot = { id: string; x: number; y: number; title: string; body: string };

/**
 * A large frame drawing with "+" hotspots. Each is a button that opens a short
 * note (one at a time; Escape or clicking it again closes it). Positions are
 * percentages of the drawing box.
 */
export function Spotlight({ drawing, hotspots }: { drawing: ReactNode; hotspots: Hotspot[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const uid = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      <div className="motion-safe:animate-float">{drawing}</div>
      {hotspots.map((h) => {
        const isOpen = open === h.id;
        const right = h.x > 60;
        return (
          <div key={h.id} className="absolute" style={{ left: `${h.x}%`, top: `${h.y}%` }}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${uid}-${h.id}`}
              onClick={() => setOpen(isOpen ? null : h.id)}
              className="group relative -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            >
              <span className="sr-only">{h.title}</span>
              <span aria-hidden="true" className="absolute inset-0 rounded-full bg-accent/40 motion-safe:animate-ping" />
              <span
                aria-hidden="true"
                className={`relative flex size-10 items-center justify-center rounded-full bg-surface text-ink shadow-[0_8px_24px_-6px_rgb(45_27_78/0.5)] ring-1 ring-ink/10 transition-transform duration-300 ${
                  isOpen ? "rotate-45 bg-ink text-surface" : "group-hover:scale-110"
                }`}
              >
                <IconPlus size={18} />
              </span>
            </button>
            <div
              id={`${uid}-${h.id}`}
              hidden={!isOpen}
              className={`absolute top-6 z-20 w-64 rounded-2xl bg-ink p-4 text-surface shadow-xl motion-safe:animate-[reveal_200ms_var(--ease-out)] ${right ? "right-0" : "left-0"}`}
            >
              <p className="font-semibold">{h.title}</p>
              <p className="mt-1 text-sm text-surface/80">{h.body}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
