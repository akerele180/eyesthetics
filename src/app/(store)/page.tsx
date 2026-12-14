import Link from "next/link";

import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { ProductCard } from "@/components/catalogue/product-card";
import { LensFinder } from "@/components/lenses/lens-finder";
import { PhotochromicDemo } from "@/components/lenses/photochromic-demo";
import { buttonClass } from "@/components/ui/button";
import { frameFor, type Category, type Product } from "@/lib/catalogue/products";
import { getLensOptions, getProducts } from "@/lib/catalogue/queries";
import { lensStyle } from "@/lib/frames/drawing";
import { formatNaira } from "@/lib/money";

export default async function Home() {
  const [all, lensOptions] = await Promise.all([getProducts(), getLensOptions()]);
  // Showcase frames for the illustrations; fall back to the first in the
  // category so the page still renders if one is renamed or retired.
  const pick = (category: Category, slug: string): Product =>
    all.find((p) => p.category === category && p.slug === slug) ??
    all.find((p) => p.category === category) ??
    all[0];
  const amara = pick("eyeglasses", "amara");
  const adaeze = pick("eyeglasses", "adaeze");
  const tunde = pick("eyeglasses", "tunde");
  const kola = pick("sunglasses", "kola");
  const emeka = pick("eyeglasses", "emeka");
  const featured = all.filter((p) => p.featured);

  const tiles = [
    { href: "/eyeglasses", title: "Eyeglasses", note: "Prescription lenses included", tone: "bg-tint-lilac", frame: frameFor(adaeze), lens: null },
    { href: "/sunglasses", title: "Sunglasses", note: "UV-blocking, prescription available", tone: "bg-tint-sand", frame: frameFor(kola), lens: null },
    { href: "/lenses/photochromic", title: "Photochromic", note: "Clear inside, dark outside", tone: "bg-tint-peach", frame: frameFor(amara, amara.colourways[1] ?? amara.colourways[0]), lens: { tint: "#3f3d3a", o: 0.72 } },
    { href: "/lenses/computer-glasses", title: "Computer glasses", note: "Focused at screen distance", tone: "bg-tint-sky", frame: frameFor(tunde), lens: null },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-10 pb-14 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-20">
          <div className="flex flex-col gap-6">
            <p className="w-fit rounded-full bg-tint-peach px-3 py-1 text-sm font-medium">
              Photochromic · Blue-light filtering · Computer lenses
            </p>
            <h1 className="font-serif text-5xl leading-[1.02] tracking-tight text-balance sm:text-7xl">
              Style on the outside. <span className="text-accent-strong italic">Smart lenses</span> on the inside.
            </h1>
            <p className="max-w-xl text-lg text-stone">
              Frames you&apos;ll want to wear, with lenses made for strong sun, long screen days and
              everything in between. Try every pair on your face, live, before you buy.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/eyeglasses" className={buttonClass("primary")}>
                Shop eyeglasses
              </Link>
              <Link href="/sunglasses" className={buttonClass("secondary", "lg")}>
                Shop sunglasses
              </Link>
            </div>
          </div>
          <div className="relative flex aspect-square items-center justify-center rounded-[2.5rem] bg-tint-peach p-8 sm:aspect-[5/4] sm:p-14">
            <PhotochromicDemo frame={frameFor(amara)} idPrefix="hero" className="w-full max-w-lg" />
          </div>
        </div>
      </section>

      {/* Category tiles */}
      <section aria-labelledby="tiles-heading" className="mx-auto w-full max-w-6xl px-4 py-8">
        <h2 id="tiles-heading" className="sr-only">
          Shop by category
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`group flex h-full flex-col justify-between gap-6 rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${t.tone}`}
              >
                <div className="flex aspect-[2/1] items-center justify-center">
                  <div
                    className="w-full max-w-[13rem] transition-transform duration-300 group-hover:scale-105"
                    style={t.lens ? lensStyle(t.lens.tint, t.lens.o) : undefined}
                  >
                    <FrameDrawing frame={t.frame} idPrefix={`tile-${t.title}`} lensVars={!!t.lens} />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-serif text-2xl">{t.title}</p>
                    <p className="text-sm text-stone">{t.note}</p>
                  </div>
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface transition-colors group-hover:bg-ink group-hover:text-surface">
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Lens advocacy */}
      <section aria-labelledby="lens-heading" className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium tracking-wide text-stone uppercase">Why lenses matter</p>
            <h2 id="lens-heading" className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">
              The frame is the look. The lens is the point.
            </h2>
            <p className="text-lg text-stone">
              Your eyes deal with a hard sun, bright offices and hours of screens. Every pair
              comes with anti-reflective, scratch-resistant, UV-blocking lenses. Then choose the
              upgrade that fits your day.
            </p>
            <Link href="/lenses" className={buttonClass("secondary", "lg", "w-fit")}>
              Compare all lenses
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            {lensOptions.map((l, i) => (
              <li key={l.id}>
                <Link
                  href={l.href}
                  className="group flex h-full flex-col gap-2 rounded-3xl border border-line p-6 transition-colors hover:border-ink/40 hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:flex-row lg:items-center lg:gap-6"
                >
                  <span className="font-serif text-5xl text-accent-strong italic lg:w-16" aria-hidden="true">
                    0{i + 1}
                  </span>
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="text-xl font-medium">{l.name}</span>
                    <span className="text-stone">{l.pitch}</span>
                  </span>
                  <span className="text-sm font-medium whitespace-nowrap">+{formatNaira(l.priceKobo)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Virtual try-on promo */}
      <section aria-labelledby="tryon-heading" className="bg-ink text-surface">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:py-20 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <p className="text-sm font-medium tracking-wide text-surface/70 uppercase">Virtual try-on</p>
            <h2 id="tryon-heading" className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">
              See it on your face before you buy.
            </h2>
            <ul className="flex flex-col gap-3 text-surface/85">
              {[
                "Live in your browser, on any frame, from its product page",
                "Shown at true size, measured from your eyes",
                "Private: your camera video never leaves your phone",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
            <Link href="/eyeglasses" className={buttonClass("inverse", "lg", "w-fit")}>
              Pick a frame to try
            </Link>
          </div>
          <TryOnIllustration frame={frameFor(emeka)} />
        </div>
      </section>

      {/* Bestsellers */}
      <section aria-labelledby="featured-heading" className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
        <div className="flex items-end justify-between gap-4">
          <h2 id="featured-heading" className="font-serif text-4xl tracking-tight">
            Featured frames
          </h2>
          <Link
            href="/eyeglasses"
            className="rounded-sm font-medium underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Shop all
          </Link>
        </div>
        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p, i) => (
            <ProductCard key={p.slug} product={p} tone={(["peach", "lilac", "sky", "sand"] as const)[i % 4]} />
          ))}
        </div>
      </section>

      {/* Lens finder */}
      <section aria-labelledby="finder-heading" className="mx-auto w-full max-w-6xl px-4 pb-20">
        <div className="rounded-[2.5rem] bg-tint-lilac p-6 sm:p-12">
          <p className="text-sm font-medium tracking-wide text-stone uppercase">Lens finder</p>
          <h2 id="finder-heading" className="mt-2 mb-10 font-serif text-4xl tracking-tight text-balance">
            Which lens suits your day? Two questions.
          </h2>
          <LensFinder />
        </div>
      </section>

      {/* Promise */}
      <section aria-labelledby="promise-heading" className="border-t border-line">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 md:grid-cols-3">
          <h2 id="promise-heading" className="sr-only">
            Our promise
          </h2>
          {[
            { t: "Straight talk about lenses", b: "We tell you what each lens does and what it doesn't. No scare stories about screens." },
            { t: "Try before you buy", b: "Every frame can be tried on live, at true size, from its product page." },
            { t: "Your data stays yours", b: "The try-on runs on your device. Prescriptions are encrypted and only seen by the people who make your lenses." },
          ].map((x) => (
            <div key={x.t} className="flex flex-col gap-2">
              <p className="font-serif text-2xl">{x.t}</p>
              <p className="text-stone">{x.b}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** A phone showing a face with the frame on: illustrates the try-on without a photo. */
function TryOnIllustration({ frame }: { frame: ReturnType<typeof frameFor> }) {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-sm">
      <div className="relative mx-auto aspect-[9/16] w-64 rounded-[2.5rem] border-[10px] border-surface/90 bg-tint-peach shadow-2xl sm:w-72">
        <div className="absolute top-3 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-surface/90" />
        <svg viewBox="0 0 200 300" className="absolute inset-0 h-full w-full">
          <ellipse cx="100" cy="300" rx="90" ry="60" className="fill-ink" />
          <rect x="82" y="200" width="36" height="50" rx="12" fill="#7a4a2e" />
          <ellipse cx="100" cy="150" rx="58" ry="72" fill="#8a5636" />
          <path d="M42 130c0-50 30-78 58-78s58 28 58 78c-8-26-30-38-58-38s-50 12-58 38z" fill="#1d1a17" />
          <path d="M88 185q12 8 24 0" stroke="#5a2f1c" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        <div className="absolute top-[45%] left-1/2 w-[72%] -translate-x-1/2 -translate-y-1/2">
          <FrameDrawing frame={frame} idPrefix="tryon-illus" />
        </div>
        <div className="absolute inset-x-6 bottom-6 rounded-full bg-surface/95 py-2 text-center text-xs font-medium text-ink">
          Emeka · Black and gold
        </div>
      </div>
    </div>
  );
}
