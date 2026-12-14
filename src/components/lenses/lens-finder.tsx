"use client";

import Link from "@/components/ui/link";
import { useState } from "react";

import { buttonClass } from "@/components/ui/button";

type Where = "screen" | "mixed" | "outdoors";
type Lean = "yes" | "no";

const Q1: { value: Where; label: string }[] = [
  { value: "screen", label: "At a screen" },
  { value: "mixed", label: "In and out all day" },
  { value: "outdoors", label: "Mostly outdoors" },
];
const Q2: { value: Lean; label: string }[] = [
  { value: "yes", label: "Yes, often" },
  { value: "no", label: "Not really" },
];

type Result = { title: string; body: string; href: string; cta: string };

function recommend(where: Where, lean: Lean): Result {
  if (where === "screen" && lean === "yes")
    return {
      title: "Computer lenses",
      body: "Leaning in or holding things further away usually means your eyes find the middle distance harder to focus on, which is common from around 40. Lenses focused at screen distance fix that.",
      href: "/lenses/computer-glasses",
      cta: "About computer glasses",
    };
  if (where === "screen")
    return {
      title: "Standard lenses, with blue-light filtering if you like it",
      body: "Every pair already has an anti-reflective coating, which cuts glare from screens and lights. Add blue-light filtering if you prefer a warmer, softer look on screen.",
      href: "/lenses/blue-light",
      cta: "About blue-light filtering",
    };
  if (where === "mixed")
    return {
      title: "Photochromic lenses",
      body: "Clear indoors and dark in the sun, so one pair covers the office, the car park and the walk between, without swapping glasses.",
      href: "/lenses/photochromic",
      cta: "About photochromic lenses",
    };
  return {
    title: "Sunglasses, with your prescription",
    body: "If you're outside for long stretches, a proper pair of sunglasses gives the deepest shade. They're available with your prescription.",
    href: "/sunglasses",
    cta: "Shop sunglasses",
  };
}

function Choice<T extends string>({
  legend,
  options,
  value,
  onChange,
  name,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-lg font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink/25 bg-surface px-5 font-medium transition-colors hover:border-ink/60 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-surface has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {value === o.value && (
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Two questions, one honest recommendation. */
export function LensFinder() {
  const [where, setWhere] = useState<Where | null>(null);
  const [lean, setLean] = useState<Lean | null>(null);
  const result = where && lean ? recommend(where, lean) : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-8">
        <Choice name="lf-where" legend="1. Where do your glasses spend most of the day?" options={Q1} value={where} onChange={setWhere} />
        <Choice name="lf-lean" legend="2. Do you lean in or hold your phone further away to read?" options={Q2} value={lean} onChange={setLean} />
      </div>
      <div aria-live="polite" className="flex min-h-56 flex-col justify-center rounded-3xl bg-surface p-6 sm:p-8">
        {result ? (
          <>
            <p className="text-sm font-medium tracking-wide text-stone uppercase">Our suggestion</p>
            <p className="mt-2 font-display text-3xl tracking-tight">{result.title}</p>
            <p className="mt-3 text-stone">{result.body}</p>
            <Link href={result.href} className={buttonClass("primary", "md", "mt-6 w-fit")}>
              {result.cta}
            </Link>
          </>
        ) : (
          <p className="text-center text-stone">Answer both questions to see which lens suits your day.</p>
        )}
      </div>
    </div>
  );
}
