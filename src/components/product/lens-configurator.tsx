"use client";

import Link from "@/components/ui/link";
import { useEffect, useId, useRef, useState } from "react";

import { addToCart } from "@/components/cart/cart-store";
import { buttonClass } from "@/components/ui/button";
import type { LensOptionId } from "@/lib/catalogue/lenses";
import type { Category } from "@/lib/catalogue/products";
import { USAGE_LABEL, type LensUsage } from "@/lib/commerce/types";
import { formatNaira } from "@/lib/money";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

export type ConfiguratorLens = { id: LensOptionId; name: string; priceKobo: number; pitch: string; href: string };

type Props = {
  category: Category;
  productSlug: string;
  productName: string;
  framePriceKobo: number;
  colour: { slug: string; name: string; frame: FrameSpec };
  lensOptions: ConfiguratorLens[];
};

const USAGE_HELP: Record<Category, Record<LensUsage, string>> = {
  eyeglasses: {
    prescription: "For seeing near or far. You'll send us your prescription after checkout.",
    non_prescription: "Clear lenses for the look, with no correction.",
  },
  sunglasses: {
    non_prescription: "Tinted UV-blocking lenses, no correction.",
    prescription: "Tinted lenses made to your prescription, sent after checkout.",
  },
};

/**
 * "Select lenses and buy": a modal with two choices (prescription or not; lens
 * upgrade) and a live total, then "Add to bag". Native <dialog> for focus
 * handling and Escape. Every option shows its name and price, not colour alone.
 */
export function LensConfigurator({ category, productSlug, productName, framePriceKobo, colour, lensOptions }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [usage, setUsage] = useState<LensUsage>(category === "sunglasses" ? "non_prescription" : "prescription");
  const [lensId, setLensId] = useState<LensOptionId | null>(null);
  const [added, setAdded] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const d = dialogRef.current;
    if (open && d && !d.open) d.showModal();
  }, [open]);

  const usages: LensUsage[] = category === "sunglasses" ? ["non_prescription", "prescription"] : ["prescription", "non_prescription"];
  const upgrades = category === "eyeglasses" ? lensOptions : [];
  const lens = upgrades.find((l) => l.id === lensId) ?? null;
  const totalKobo = framePriceKobo + (lens?.priceKobo ?? 0);
  const needsPrescription = (id: LensOptionId) => id === "computer";

  const chooseUsage = (u: LensUsage) => {
    setUsage(u);
    if (u === "non_prescription" && lensId && needsPrescription(lensId)) setLensId(null);
  };

  const add = () => {
    addToCart({
      category,
      productSlug,
      colourSlug: colour.slug,
      usage,
      lensOptionId: lens?.id ?? null,
      display: {
        name: productName,
        colourName: colour.name,
        lensLabel: [USAGE_LABEL[usage], lens?.name].filter(Boolean).join(" · "),
        unitPriceKobo: totalKobo,
        frame: colour.frame,
      },
    });
    setAdded(true);
  };

  const radioCard =
    "flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-ink/40 has-[:checked]:border-2 has-[:checked]:border-ink has-[:checked]:p-[15px] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink";
  const dot =
    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-ink/40 peer-checked:border-ink after:size-2.5 after:rounded-full after:bg-ink after:opacity-0 peer-checked:after:opacity-100";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setAdded(false);
          setOpen(true);
        }}
        className={buttonClass("primary", "lg", "w-full")}
      >
        Select lenses and buy
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-surface p-0 text-ink backdrop:bg-ink/60 sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:max-w-xl sm:rounded-3xl"
      >
        {open && (
          <div className="flex min-h-full flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-line p-4 sm:px-6">
              <h2 id={titleId} className="font-display text-2xl">
                {added ? "Added to your bag" : `Lenses for ${productName}`}
              </h2>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span className="sr-only">Close</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {added ? (
              <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6" role="status">
                <p>
                  {productName} in {colour.name.toLowerCase()}, {[USAGE_LABEL[usage], lens?.name].filter(Boolean).join(" with ").toLowerCase()}.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link href="/bag" className={buttonClass("primary", "lg", "flex-1")}>
                    View bag and check out
                  </Link>
                  <button type="button" onClick={() => dialogRef.current?.close()} className={buttonClass("secondary", "lg", "flex-1")}>
                    Keep shopping
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-1 flex-col gap-8 p-4 sm:p-6">
                  <fieldset className="flex flex-col gap-3">
                    <legend className="mb-3 text-lg font-medium">1. How will you use them?</legend>
                    {usages.map((u) => (
                      <label key={u} className={radioCard}>
                        <input type="radio" name="usage" value={u} checked={usage === u} onChange={() => chooseUsage(u)} className="peer sr-only" />
                        <span aria-hidden="true" className={dot} />
                        <span className="flex flex-col gap-1">
                          <span className="font-medium">{USAGE_LABEL[u]}</span>
                          <span className="text-sm text-stone">{USAGE_HELP[category][u]}</span>
                        </span>
                        <span className="ml-auto text-sm font-medium whitespace-nowrap">Included</span>
                      </label>
                    ))}
                  </fieldset>

                  {upgrades.length > 0 && (
                    <fieldset className="flex flex-col gap-3">
                      <legend className="mb-3 text-lg font-medium">2. Choose your lenses</legend>
                      <label className={radioCard}>
                        <input type="radio" name="lens" value="standard" checked={lensId === null} onChange={() => setLensId(null)} className="peer sr-only" />
                        <span aria-hidden="true" className={dot} />
                        <span className="flex flex-col gap-1">
                          <span className="font-medium">Standard</span>
                          <span className="text-sm text-stone">Anti-reflective, scratch-resistant, UV-blocking.</span>
                        </span>
                        <span className="ml-auto text-sm font-medium whitespace-nowrap">Included</span>
                      </label>
                      {upgrades.map((l) => {
                        const blocked = needsPrescription(l.id) && usage !== "prescription";
                        return (
                          <label key={l.id} className={radioCard}>
                            <input
                              type="radio"
                              name="lens"
                              value={l.id}
                              checked={lensId === l.id}
                              disabled={blocked}
                              onChange={() => setLensId(l.id)}
                              aria-describedby={blocked ? `${l.id}-needs-rx` : undefined}
                              className="peer sr-only"
                            />
                            <span aria-hidden="true" className={dot} />
                            <span className="flex flex-col gap-1">
                              <span className="font-medium">{l.name}</span>
                              <span className="text-sm text-stone">{l.pitch}</span>
                              {blocked && (
                                <span id={`${l.id}-needs-rx`} className="text-sm font-medium">
                                  Needs prescription lenses.
                                </span>
                              )}
                              <Link href={l.href} className="w-fit text-sm underline underline-offset-4" target="_blank">
                                Learn more<span className="sr-only"> about {l.name.toLowerCase()} (opens in a new tab)</span>
                              </Link>
                            </span>
                            <span className="ml-auto text-sm font-medium whitespace-nowrap">+{formatNaira(l.priceKobo)}</span>
                          </label>
                        );
                      })}
                    </fieldset>
                  )}
                </div>

                <div className="sticky bottom-0 flex flex-col gap-3 border-t border-line bg-surface p-4 sm:px-6">
                  <p className="flex items-baseline justify-between">
                    <span>Total</span>
                    <span className="text-xl font-medium" aria-live="polite">
                      {formatNaira(totalKobo)}
                    </span>
                  </p>
                  <button type="button" onClick={add} className={buttonClass("primary", "lg", "w-full")}>
                    Add to bag
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
