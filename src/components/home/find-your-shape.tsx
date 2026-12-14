"use client";

import Link from "@/components/ui/link";
import { useState, type ReactNode } from "react";

import { IconArrowRight } from "@/components/ui/icons";

export type ShapeItem = { id: string; label: string; blurb: string; href: string; drawing: ReactNode };

/**
 * Big typographic list of frame shapes. Hovering or focusing a shape swaps the
 * drawing beside it (and its one-line description); each name is a link to
 * that shape's listing.
 */
export function FindYourShape({ shapes }: { shapes: ShapeItem[] }) {
  const [active, setActive] = useState(shapes[0]?.id);
  const current = shapes.find((s) => s.id === active) ?? shapes[0];

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
      <ul className="flex flex-col">
        {shapes.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id}>
              <Link
                href={s.href}
                onMouseEnter={() => setActive(s.id)}
                onFocus={() => setActive(s.id)}
                className="group flex items-center gap-4 rounded-xl py-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
              >
                <span
                  className={`font-display text-4xl transition-colors duration-200 sm:text-5xl ${on ? "text-ink" : "text-ink/30 group-hover:text-ink/60"}`}
                >
                  {s.label}
                </span>
                <IconArrowRight
                  size={28}
                  className={`text-accent transition-[opacity,transform] duration-300 ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"}`}
                />
              </Link>
              {on && <p className="pb-2 text-sm text-stone">{s.blurb}</p>}
            </li>
          );
        })}
      </ul>
      <div className="relative aspect-[5/4] overflow-hidden rounded-[2rem] bg-gradient-to-br from-panel to-panel-strong">
        <div aria-hidden="true" className="absolute top-1/2 left-1/2 size-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-3xl" />
        {shapes.map((s) => (
          <div
            key={s.id}
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center p-12 transition-[opacity,transform] duration-500 ${
              s.id === current.id ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            <div className="w-full max-w-md">{s.drawing}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
