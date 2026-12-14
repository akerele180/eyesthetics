"use client";

import Link from "@/components/ui/link";
import { useState, type ReactNode } from "react";

import { FavouriteButton } from "@/components/account/favourite-button";
import { TryOnDialog } from "@/components/tryon/try-on-dialog";
import type { Category } from "@/lib/catalogue/products";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

import { LensConfigurator, type ConfiguratorLens } from "./lens-configurator";

type LensPreview = { id: string; label: string; tint: string; opacity: number };
type Upgrade = { id: string; name: string; price: string; pitch: string; href: string };

type Props = {
  name: string;
  eyebrow: string;
  price: string;
  priceNote: string;
  fit: { label: string; widthMm: number };
  colourways: { id: string; name: string; swatch: string; frame: FrameSpec; drawing: ReactNode }[];
  /** Eyeglasses only: illustrated lens previews (first is the default). */
  lensPreviews: LensPreview[];
  upgrades: Upgrade[];
  included: string[];
  buy: { category: Category; productSlug: string; framePriceKobo: number; lensOptions: ConfiguratorLens[] };
  /** Description and measurements: under the image on desktop, after the buy box on phones. */
  details?: ReactNode;
};

/** Display opacity for a lens drawing (mirrors displayLensOpacity in drawing.ts). */
const shown = (o: number) => Math.min(0.85, o + 0.18);

export function ProductView(props: Props) {
  const { name, eyebrow, price, priceNote, fit, colourways, lensPreviews, upgrades, included, details, buy } = props;
  const [colourIndex, setColourIndex] = useState(0);
  const [lensIndex, setLensIndex] = useState(0);
  const colour = colourways[colourIndex];

  const lens = lensPreviews[lensIndex];
  // Sunglasses keep their own tint; eyeglasses follow the chosen preview.
  const lensVars = lens
    ? { "--lens-tint": lens.tint, "--lens-o": shown(lens.opacity) }
    : { "--lens-tint": colour.frame.lensTint, "--lens-o": shown(colour.frame.lensOpacity) };

  const selectFrame = (frame: FrameSpec) => {
    const i = colourways.findIndex((c) => c.frame.id === frame.id);
    if (i >= 0) setColourIndex(i);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-x-14 lg:gap-y-16">
      {/* Gallery */}
      <div className="flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
        <div
          className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-brand/15 bg-panel p-8 sm:p-14 [transition:--lens-tint_500ms_ease-out,--lens-o_500ms_ease-out]"
          style={lensVars as React.CSSProperties}
        >
          {colourways.map((c, i) => (
            <div
              key={c.id}
              className={`absolute inset-0 flex items-center justify-center p-8 transition-opacity duration-300 sm:p-14 ${i === colourIndex ? "opacity-100" : "opacity-0"}`}
              aria-hidden={i !== colourIndex}
            >
              <div className="w-full max-w-lg">{c.drawing}</div>
            </div>
          ))}
        </div>

        {lensPreviews.length > 1 && (
          <div role="group" aria-label="Preview lens type" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-stone" aria-hidden="true">
              Preview lenses
            </span>
            {lensPreviews.map((l, i) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={i === lensIndex}
                onClick={() => setLensIndex(i)}
                className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  i === lensIndex ? "border-ink bg-ink text-surface" : "border-ink/20 hover:border-ink/50"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Buy box */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium tracking-wide text-stone uppercase">{eyebrow}</p>
          <div className="flex items-start justify-between gap-4">
            <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{name}</h1>
            <FavouriteButton category={buy.category} slug={buy.productSlug} name={name} size="lg" className="shrink-0" />
          </div>
          <p className="mt-2 text-xl font-medium">{price}</p>
          <p className="text-sm text-stone">{priceNote}</p>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm">
            <span className="text-stone">Colour: </span>
            <span className="font-medium">{colour.name}</span>
          </legend>
          <div className="-ml-1 flex flex-wrap gap-1">
            {colourways.map((c, i) => (
              <label
                key={c.id}
                title={c.name}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink"
              >
                <input
                  type="radio"
                  name="colour"
                  value={c.id}
                  checked={i === colourIndex}
                  onChange={() => setColourIndex(i)}
                  className="sr-only"
                  aria-label={c.name}
                />
                <span
                  aria-hidden="true"
                  className={`size-8 rounded-full border border-ink/20 ring-offset-2 ring-offset-surface ${i === colourIndex ? "ring-2 ring-ink" : ""}`}
                  style={{ backgroundColor: c.swatch }}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <p className="flex items-center gap-2 text-sm">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-stone" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3" />
          </svg>
          <span>
            <span className="font-medium">{fit.label} fit</span>
            <span className="text-stone"> · about {fit.widthMm} mm wide</span>
          </span>
        </p>

        <div className="flex flex-col gap-3">
          <LensConfigurator
            category={buy.category}
            productSlug={buy.productSlug}
            productName={name}
            framePriceKobo={buy.framePriceKobo}
            colour={{ slug: colour.id, name: colour.name, frame: colour.frame }}
            lensOptions={buy.lensOptions}
          />
          <TryOnDialog
            productName={name}
            frames={colourways.map((c) => c.frame)}
            frameId={colour.frame.id}
            onFrameChange={selectFrame}
            className="w-full"
          />
          <p className="text-center text-sm text-stone">
            Try-on runs on your device; nothing is uploaded.
          </p>
        </div>

        <div className="rounded-2xl bg-panel p-5">
          <p className="font-medium">Included with every pair</p>
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {included.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-accent-strong" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {upgrades.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="font-medium">Lens upgrades</p>
            <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line">
              {upgrades.map((u) => (
                <li key={u.id} className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <Link
                      href={u.href}
                      className="font-medium underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      {u.name}
                    </Link>
                    <p className="mt-1 text-sm text-stone">{u.pitch}</p>
                  </div>
                  <p className="text-sm font-medium whitespace-nowrap">{u.price}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {details && <div className="flex flex-col gap-12 lg:col-start-1 lg:row-start-2">{details}</div>}
    </div>
  );
}
