import type { Metadata } from "next";
import Link from "@/components/ui/link";

import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { LensFinder } from "@/components/lenses/lens-finder";
import { Section } from "@/components/lenses/lens-blocks";
import { PhotochromicDemo } from "@/components/lenses/photochromic-demo";
import { INCLUDED, type LensOptionId } from "@/lib/catalogue/lenses";
import { frameFor } from "@/lib/catalogue/products";
import { getLensOptions, getProducts } from "@/lib/catalogue/queries";
import { lensStyle } from "@/lib/frames/drawing";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = {
  title: "Lenses: photochromic, blue-light filtering and computer",
  description:
    "Every pair comes with anti-reflective, scratch-resistant, UV-blocking lenses. Compare photochromic, blue-light filtering and computer lens upgrades.",
  alternates: { canonical: "/lenses" },
};

const TONE: Record<LensOptionId, string> = {
  photochromic: "bg-tint-peach",
  "blue-light": "bg-tint-sand",
  computer: "bg-tint-sky",
};

export default async function LensesPage() {
  const [eyeglasses, lensOptions] = await Promise.all([getProducts("eyeglasses"), getLensOptions()]);
  const pick = (slug: string) => frameFor(eyeglasses.find((p) => p.slug === slug) ?? eyeglasses[0]);
  const amara = pick("amara");
  const adaeze = pick("adaeze");
  const tunde = pick("tunde");

  const visual: Record<LensOptionId, React.ReactNode> = {
    photochromic: <PhotochromicDemo frame={amara} idPrefix="lens-pc" className="w-full max-w-xs" />,
    "blue-light": (
      <div className="w-full max-w-xs" style={lensStyle("#efe0a6", 0.32)}>
        <FrameDrawing frame={adaeze} idPrefix="lens-bl" lensVars />
      </div>
    ),
    computer: (
      <div className="w-full max-w-xs">
        <FrameDrawing frame={tunde} idPrefix="lens-cg" />
      </div>
    ),
  };

  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-12 sm:pt-16">
        <p className="text-sm font-medium tracking-wide text-stone uppercase">Lenses</p>
        <h1 className="mt-3 max-w-4xl font-display text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl">
          The frame is the look. <span className="text-accent-strong italic">The lens is the point.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-stone">
          Every pair starts with good lenses. Then pick the upgrade that fits your day: the sun,
          the screen, or both. We&apos;ll always tell you plainly what each one does.
        </p>
      </section>

      <Section id="included" title="Included with every pair">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INCLUDED.map((i) => (
            <li key={i.title} className="flex flex-col gap-2 rounded-2xl bg-panel p-6">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5 text-accent-strong" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="text-lg font-medium">{i.title}</p>
              <p className="text-stone">{i.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="upgrades" title="Lens upgrades">
        <ul className="flex flex-col gap-6">
          {lensOptions.map((l, i) => (
            <li
              key={l.id}
              className={`grid items-center gap-8 overflow-hidden rounded-3xl p-6 sm:p-10 lg:grid-cols-2 ${TONE[l.id]}`}
            >
              <div className={`flex flex-col gap-3 ${i % 2 ? "lg:order-2" : ""}`}>
                <h3 className="font-display text-3xl tracking-tight">{l.name}</h3>
                <p className="text-lg text-stone">{l.pitch}</p>
                <p className="font-medium">+{formatNaira(l.priceKobo)}</p>
                <Link
                  href={l.href}
                  className="mt-2 w-fit rounded-full bg-ink px-6 py-3 font-medium text-surface hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  Learn about {l.shortName.toLowerCase()}
                </Link>
              </div>
              <div className="flex justify-center">{visual[l.id]}</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="finder" title="Not sure which lens? Two questions." className="pb-20">
        <div className="rounded-3xl bg-tint-lilac p-6 sm:p-10">
          <LensFinder />
        </div>
      </Section>
    </>
  );
}
