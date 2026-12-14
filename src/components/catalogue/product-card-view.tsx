"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

const TONES = {
  panel: "bg-panel",
  peach: "bg-tint-peach",
  lilac: "bg-tint-lilac",
  sky: "bg-tint-sky",
  sand: "bg-tint-sand",
} as const;

type Props = {
  href: string;
  name: string;
  headingLevel: "h2" | "h3";
  tone: keyof typeof TONES;
  meta: string;
  price: string;
  colourways: { id: string; name: string; swatch: string; drawing: ReactNode }[];
};

/**
 * Product card. The image and name link to the product page; the swatches are
 * separate buttons that switch the drawing in place (radio-like, so the
 * selected one has a ring plus aria-pressed, and the colour name is shown).
 */
export function ProductCardView({ href, name, headingLevel: Heading, tone, meta, price, colourways }: Props) {
  const [index, setIndex] = useState(0);
  const current = colourways[index];

  return (
    <article className="group flex flex-col gap-3">
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-accent/55 px-7 transition-colors group-hover:border-accent ${TONES[tone]}`}
      >
        {colourways.map((c, i) => (
          <div
            key={c.id}
            className={`absolute inset-0 flex items-center justify-center px-7 transition-opacity duration-300 ${i === index ? "opacity-100" : "opacity-0"}`}
          >
            <div className="w-full max-w-[17rem] transition-transform duration-300 group-hover:scale-[1.04]">
              {c.drawing}
            </div>
          </div>
        ))}
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Heading className="font-serif text-xl">
            <Link
              href={href}
              className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {name}
            </Link>
          </Heading>
          <p className="text-sm text-stone">
            {meta} · {current.name}
          </p>
        </div>
        <p className="font-medium whitespace-nowrap">{price}</p>
      </div>

      {colourways.length > 1 && (
        <div role="group" aria-label={`${name} colours`} className="-ml-1.5 flex flex-wrap gap-1">
          {colourways.map((c, i) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={i === index}
              aria-label={c.name}
              title={c.name}
              onClick={() => setIndex(i)}
              className="flex size-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink"
            >
              <span
                aria-hidden="true"
                className={`size-6 rounded-full border border-ink/20 ring-offset-2 ring-offset-surface ${i === index ? "ring-2 ring-ink" : ""}`}
                style={{ backgroundColor: c.swatch }}
              />
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
