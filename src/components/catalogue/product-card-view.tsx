"use client";

import Link from "@/components/ui/link";
import { useState, type ReactNode } from "react";

import { FavouriteButton } from "@/components/account/favourite-button";
import { IconCamera } from "@/components/ui/icons";

const TONES = {
  panel: "bg-panel",
  peach: "bg-tint-peach",
  lilac: "bg-tint-lilac",
  sky: "bg-tint-sky",
  sand: "bg-tint-sand",
} as const;

type Props = {
  href: string;
  category: string;
  slug: string;
  name: string;
  headingLevel: "h2" | "h3";
  tone: keyof typeof TONES;
  badges: string[];
  meta: string;
  note?: string;
  price: string;
  colourways: { id: string; name: string; swatch: string; drawing: ReactNode }[];
};

/**
 * Product card. The whole card links to the product (one link, named by the
 * frame); the swatches are separate buttons that switch the drawing in place,
 * with a ring plus aria-pressed and the colour name in text (not colour alone).
 */
export function ProductCardView({ href, category, slug, name, headingLevel: Heading, tone, badges, meta, note, price, colourways }: Props) {
  const [index, setIndex] = useState(0);
  const current = colourways[index];

  return (
    <article
      className={`group relative flex flex-col rounded-[1.75rem] p-2 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgb(45_27_78/0.45)] ${TONES[tone]}`}
    >
      <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden rounded-[1.35rem] bg-surface/60">
        {badges.length > 0 && (
          <ul className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
            {badges.map((b) => (
              <li key={b} className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
                {b}
              </li>
            ))}
          </ul>
        )}
        {colourways.map((c, i) => (
          <div
            key={c.id}
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center px-8 transition-opacity duration-300 ${i === index ? "opacity-100" : "opacity-0"}`}
          >
            <div className="w-full max-w-[16rem] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:scale-[1.06]">
              {c.drawing}
            </div>
          </div>
        ))}
        <FavouriteButton category={category} slug={slug} name={name} className="absolute top-2.5 right-2.5 z-10" />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-surface/90 px-2.5 py-1 text-xs font-semibold text-ink backdrop-blur">
          <IconCamera size={15} className="text-brand" />
          Try on live
        </span>
      </div>

      <div className="flex flex-col gap-2 px-3 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <Heading className="font-display text-xl leading-tight">
            {/* Stretched link: the whole card is clickable, but only this is in the tab order. */}
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-[1.75rem] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
            >
              {name}
            </Link>
          </Heading>
          <p className="font-semibold whitespace-nowrap">{price}</p>
        </div>
        <p className="text-sm text-stone">
          {meta} · <span className="text-ink">{current.name}</span>
        </p>
        {note && (
          <p className="flex items-start gap-2 text-sm text-ink">
            <span aria-hidden="true" className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-accent" />
            {note}
          </p>
        )}
        {colourways.length > 1 && (
          <div className="relative z-10 flex items-center gap-2">
            <div role="group" aria-label={`${name} colours`} className="-ml-1.5 flex gap-0.5">
              {colourways.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={i === index}
                  aria-label={c.name}
                  title={c.name}
                  onClick={() => setIndex(i)}
                  onMouseEnter={() => setIndex(i)}
                  className="flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink"
                >
                  <span
                    aria-hidden="true"
                    className={`size-5 rounded-full border border-ink/15 ring-offset-2 ring-offset-panel transition-shadow ${i === index ? "ring-2 ring-brand" : ""}`}
                    style={{ backgroundColor: c.swatch }}
                  />
                </button>
              ))}
            </div>
            <span className="text-xs font-medium text-stone">{colourways.length} colours</span>
          </div>
        )}
      </div>
    </article>
  );
}
