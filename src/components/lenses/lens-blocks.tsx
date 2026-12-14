import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { ProductCard } from "@/components/catalogue/product-card";
import { buttonClass } from "@/components/ui/button";
import { getProducts } from "@/lib/catalogue/queries";

/** Shared building blocks for the lens pages. */

export function LensHero({
  eyebrow,
  title,
  lede,
  price,
  visual,
  tone = "bg-tint-peach",
}: {
  eyebrow: string;
  title: string;
  lede: string;
  price?: string;
  visual: ReactNode;
  tone?: string;
}) {
  return (
    <section className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:py-16 lg:grid-cols-2">
      <div className="flex flex-col gap-5">
        <p className="text-sm font-medium tracking-wide text-stone uppercase">{eyebrow}</p>
        <h1 className="font-display text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl">{title}</h1>
        <p className="max-w-prose text-lg text-stone">{lede}</p>
        {price && <p className="font-medium">{price}</p>}
        <div className="flex flex-wrap gap-3">
          <Link href="/eyeglasses" className={buttonClass("primary")}>
            Shop eyeglasses
          </Link>
          <Link href="/lenses" className={buttonClass("secondary", "lg")}>
            Compare lenses
          </Link>
        </div>
      </div>
      <div className={`flex aspect-[5/4] items-center justify-center rounded-3xl p-8 sm:p-12 ${tone}`}>{visual}</div>
    </section>
  );
}

export function Section({
  title,
  children,
  id,
  className = "",
}: {
  title: string;
  children: ReactNode;
  id: string;
  className?: string;
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className={`mx-auto w-full max-w-7xl px-4 py-12 ${className}`}>
      <h2 id={`${id}-heading`} className="max-w-3xl font-display text-3xl tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function PointGrid({ points }: { points: { title: string; body: string }[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {points.map((p) => (
        <li key={p.title} className="flex flex-col gap-2 rounded-2xl bg-panel p-6">
          <p className="text-lg font-medium">{p.title}</p>
          <p className="text-stone">{p.body}</p>
        </li>
      ))}
    </ul>
  );
}

/** "Good to know" box for honest limits and what the evidence says. */
export function Honest({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="rounded-3xl border-2 border-ink p-6 sm:p-8">
      <p className="flex items-center gap-2 text-sm font-medium tracking-wide uppercase">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-accent-strong" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.01" />
        </svg>
        Good to know
      </p>
      <p className="mt-3 font-display text-2xl tracking-tight">{title}</p>
      <div className="mt-3 flex max-w-prose flex-col gap-3 text-stone">{children}</div>
    </aside>
  );
}

export function ScreenHabits() {
  const habits = [
    { title: "20-20-20", body: "Every 20 minutes, look at something about 20 feet (6 m) away for 20 seconds." },
    { title: "Arm's length", body: "Keep your screen about an arm's length away and slightly below eye level." },
    { title: "Blink", body: "We blink less when we concentrate. Dry, tired eyes often come from that, not the light." },
    { title: "Cut the glare", body: "Avoid a bright window behind your screen and turn screen brightness to match the room." },
    { title: "Get your eyes checked", body: "An out-of-date prescription is one of the most common reasons screens feel tiring." },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {habits.map((h) => (
        <li key={h.title} className="rounded-2xl bg-tint-sky p-5">
          <p className="font-medium">{h.title}</p>
          <p className="mt-1 text-sm text-stone">{h.body}</p>
        </li>
      ))}
    </ul>
  );
}

export async function ShopStrip({ title = "Frames that take these lenses" }: { title?: string }) {
  const products = (await getProducts("eyeglasses")).slice(0, 3);
  const tones = ["peach", "lilac", "sky"] as const;
  return (
    <Section id="shop" title={title}>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p, i) => (
          <ProductCard key={p.slug} product={p} tone={tones[i]} />
        ))}
      </div>
      <Link href="/eyeglasses" className={buttonClass("secondary", "lg", "mt-10")}>
        See all eyeglasses
      </Link>
    </Section>
  );
}

/** Focus distances, for the computer-glasses page. */
export function DistanceDiagram() {
  const zones = [
    { label: "Reading", range: "about 40 cm", x: 120, active: false },
    { label: "Screen", range: "50 to 80 cm", x: 250, active: true },
    { label: "Distance", range: "6 m and beyond", x: 420, active: false },
  ];
  return (
    <figure className="w-full">
      <svg viewBox="0 0 480 220" role="img" aria-labelledby="dd-title dd-desc" className="h-auto w-full">
        <title id="dd-title">Where computer lenses focus</title>
        <desc id="dd-desc">
          Reading glasses focus at about 40 cm, distance glasses at 6 metres and beyond. Computer lenses focus in between, at 50 to 80 cm, where a screen sits.
        </desc>
        <circle cx="40" cy="110" r="22" className="fill-ink" />
        <circle cx="48" cy="104" r="5" className="fill-surface" />
        <line x1="70" y1="110" x2="460" y2="110" className="stroke-stone" strokeWidth="2" strokeDasharray="4 6" />
        {zones.map((z) => (
          <g key={z.label}>
            {z.active && <rect x={z.x - 70} y="30" width="140" height="160" rx="18" className="fill-surface stroke-accent" strokeWidth="1.5" />}
            <circle cx={z.x} cy="110" r={z.active ? 12 : 8} className={z.active ? "fill-accent-strong" : "fill-stone"} />
            <text x={z.x} y="70" textAnchor="middle" fontSize="18" fontWeight="600" className="fill-ink">
              {z.label}
            </text>
            <text x={z.x} y="160" textAnchor="middle" fontSize="14" className="fill-stone">
              {z.range}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
