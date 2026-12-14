import Image from "next/image";
import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { LogoMark } from "@/components/brand/logo";
import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { ProductCard } from "@/components/catalogue/product-card";
import { FindYourShape } from "@/components/home/find-your-shape";
import { HeroCarousel, type HeroSlide } from "@/components/home/hero-carousel";
import { SeeThrough } from "@/components/home/see-through";
import { Spotlight } from "@/components/home/spotlight";
import { Faq } from "@/components/lenses/faq";
import { LensFinder } from "@/components/lenses/lens-finder";
import { PhotochromicDemo } from "@/components/lenses/photochromic-demo";
import { buttonClass } from "@/components/ui/button";
import {
  IconArrowRight,
  IconCamera,
  IconDocument,
  IconGlasses,
  IconLayers,
  IconLock,
  IconMonitor,
  IconSearchOrder,
  IconShield,
  IconSparkle,
  IconSun,
} from "@/components/ui/icons";
import { Rail } from "@/components/ui/rail";
import { frameFor, productPath, type Category, type Product } from "@/lib/catalogue/products";
import { getProducts } from "@/lib/catalogue/queries";
import { lensStyle } from "@/lib/frames/drawing";
import { SHAPE_LABEL, type FrameShape } from "@/lib/tryon/frames/catalogue";

const SHAPE_BLURB: Record<FrameShape, string> = {
  rectangle: "Clean lines that sharpen softer, rounder faces.",
  round: "Softens strong jaws and angular features.",
  oval: "Easy, balanced and quietly flattering on most faces.",
  "cat-eye": "Lifts at the corners for instant confidence.",
  aviator: "The classic teardrop, made for bright days.",
  browline: "A bold brow on top, fine metal below.",
};

export default async function Home() {
  const all = await getProducts();
  const pick = (category: Category, slug: string): Product =>
    all.find((p) => p.category === category && p.slug === slug) ?? all.find((p) => p.category === category) ?? all[0];
  const amara = pick("eyeglasses", "amara");
  const tunde = pick("eyeglasses", "tunde");
  const emeka = pick("eyeglasses", "emeka");
  const adaeze = pick("eyeglasses", "adaeze");
  const kola = pick("sunglasses", "kola");
  const featured = [...all.filter((p) => p.featured), ...all.filter((p) => !p.featured)];

  const slides: HeroSlide[] = [
    {
      id: "photochromic",
      eyebrow: "Photochromic lenses",
      title: (
        <>
          Clear inside.
          <br />
          <span className="text-accent-soft">Shades outside.</span>
        </>
      ),
      body: "One pair that darkens in the sun and clears indoors. Add it to any frame, with your prescription.",
      primary: { href: "/eyeglasses", label: "Shop eyeglasses" },
      secondary: { href: "/lenses/photochromic", label: "How it works" },
      visual: (
        <GlassCard>
          <PhotochromicDemo frame={frameFor(amara)} idPrefix="hero-pc" className="w-full max-w-md" />
        </GlassCard>
      ),
    },
    {
      id: "try-on",
      eyebrow: "Virtual try-on",
      title: (
        <>
          See it on your face
          <br />
          <span className="text-accent-soft">before you buy.</span>
        </>
      ),
      body: "Live in your browser, at true size, on every frame. Your camera video never leaves your phone.",
      primary: { href: "/eyeglasses", label: "Find a frame to try" },
      secondary: { href: "/sunglasses", label: "Shop sunglasses" },
      visual: <TryOnIllustration frame={frameFor(emeka)} label={`${emeka.name} · ${emeka.colourways[0].name}`} />,
    },
    {
      id: "computer",
      eyebrow: "Computer glasses",
      title: (
        <>
          Stop leaning in
          <br />
          <span className="text-accent-soft">to your screen.</span>
        </>
      ),
      body: "Lenses focused at screen distance, for anyone who pushes their glasses up to read the laptop.",
      primary: { href: "/lenses/computer-glasses", label: "About computer glasses" },
      secondary: { href: "/eyeglasses", label: "Shop eyeglasses" },
      visual: <ScreenIllustration drawing={<FrameDrawing frame={frameFor(tunde)} idPrefix="hero-cg" />} />,
    },
  ];

  const needs = [
    { href: "/lenses/computer-glasses", title: "Screen days", note: "Computer lenses, focused at arm's length", icon: IconMonitor, frame: frameFor(tunde), lens: null, tone: "from-[#efe6fa] to-[#e1d3f3]" },
    { href: "/sunglasses", title: "Sun and the city", note: "UV-blocking sunglasses, prescription available", icon: IconSun, frame: frameFor(kola), lens: null, tone: "from-[#fbe9f2] to-[#f2d6e6]" },
    { href: "/lenses/photochromic", title: "In and out all day", note: "Photochromic: clear inside, dark in the sun", icon: IconSparkle, frame: frameFor(amara, amara.colourways[1] ?? amara.colourways[0]), lens: { tint: "#3f3d3a", o: 0.72 }, tone: "from-[#ece6f8] to-[#ddd1f1]" },
    { href: "/eyeglasses", title: "Every day", note: "Prescription lenses included in the price", icon: IconGlasses, frame: frameFor(adaeze), lens: null, tone: "from-[#f4ecfb] to-[#e8dcf6]" },
  ];

  const shapeOrder: FrameShape[] = ["rectangle", "round", "cat-eye", "oval", "aviator", "browline"];
  const shapes = shapeOrder
    .map((shape) => {
      const p = all.find((x) => x.geometry.shape === shape);
      return p
        ? {
            id: shape,
            label: SHAPE_LABEL[shape],
            blurb: SHAPE_BLURB[shape],
            href: `/${p.category}?shape=${shape}`,
            drawing: <FrameDrawing frame={frameFor(p)} idPrefix={`shape-${shape}`} />,
          }
        : null;
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  const faqs = [
    {
      q: "How does the virtual try-on work?",
      a: "Open any frame and tap Try on virtually. Your camera shows the frame on your face, live, sized from your eyes. Everything runs in your browser: your video is never uploaded or recorded.",
    },
    {
      q: "Do I need a prescription?",
      a: "Only for prescription lenses. Choose non-prescription for clear lenses with no correction. If you choose prescription lenses, you send us a photo or PDF of a recent prescription after you pay, and we check it before making your lenses.",
    },
    {
      q: "What comes with every pair?",
      a: "Lenses with anti-reflective and scratch-resistant coatings and UV protection, plus your single-vision prescription if you need one. Photochromic, blue-light filtering and computer lenses are optional upgrades.",
    },
    {
      q: "How do I pay?",
      a: "On Paystack's secure page, by card, bank transfer or USSD. We never see your card details.",
    },
    {
      q: "How do I check my order or send my prescription later?",
      a: "Use Find your order at the bottom of any page with your order number (it starts with EYE) and the email you used at checkout.",
    },
  ];

  return (
    <>
      <HeroCarousel slides={slides} />

      {/* Promise strip */}
      <section aria-label="Why Eyesthetics" className="overflow-hidden border-b border-line py-5">
        <div className="flex w-max motion-safe:animate-marquee hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center gap-10 pr-10">
              {[
                { icon: IconCamera, t: "Try on live, at true size" },
                { icon: IconShield, t: "UV protection on every pair" },
                { icon: IconLayers, t: "Anti-reflective coating included" },
                { icon: IconDocument, t: "Prescriptions checked by us" },
                { icon: IconLock, t: "Secure payment with Paystack" },
                { icon: IconSparkle, t: "Photochromic, blue-light and computer lenses" },
              ].map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-3 text-sm font-semibold whitespace-nowrap">
                  <Icon size={20} className="text-brand" />
                  {t}
                  <span aria-hidden="true" className="ml-7 size-1.5 rounded-full bg-accent" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      {/* Featured */}
      <Section id="featured" eyebrow="The collection" title="Featured frames" action={{ href: "/eyeglasses", label: "Shop all" }}>
        <Rail label="Featured frames">
          {featured.map((p, i) => (
            <li key={p.slug} className="w-[78vw] max-w-[20rem] shrink-0 snap-start sm:w-[19rem]">
              <ProductCard product={p} tone={(["lilac", "sky", "sand", "peach"] as const)[i % 4]} />
            </li>
          ))}
        </Rail>
      </Section>

      {/* Spotlight */}
      <section aria-labelledby="spot-heading" className="mx-auto w-full max-w-7xl px-4 py-16 sm:py-24">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2.5rem] bg-panel px-6 py-12 sm:px-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-5">
            <Eyebrow>Frame spotlight</Eyebrow>
            <h2 id="spot-heading" className="font-display text-4xl leading-[1.05] text-balance sm:text-5xl">
              Meet {emeka.name}.
            </h2>
            <p className="max-w-md text-lg text-stone">{emeka.description} Tap the points on the frame to see what makes it.</p>
            <div className="flex flex-wrap gap-3">
              <Link href={productPath(emeka)} className={buttonClass("primary")}>
                Shop {emeka.name}
              </Link>
              <Link href={productPath(emeka)} className={buttonClass("secondary", "lg")}>
                <IconCamera size={18} />
                Try it on
              </Link>
            </div>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <Spotlight
              drawing={<FrameDrawing frame={frameFor(emeka)} idPrefix="spot" title={`${emeka.name} browline frame`} />}
              hotspots={[
                { id: "brow", x: 22, y: 22, title: "Acetate brow bar", body: "A bold bar along the brow line: the classic browline look, softened by rounded ends." },
                { id: "bridge", x: 50, y: 36, title: "Double bridge", body: "Two bridges share the weight, so the frame sits steady on your nose." },
                { id: "rim", x: 30, y: 86, title: "Fine metal rim", body: "A slim metal rim keeps the bottom half light and barely there." },
                { id: "size", x: 92, y: 30, title: `Size ${emeka.geometry.lensWidth}-${emeka.geometry.bridge}-${emeka.geometry.templeLength}`, body: "Lens width, bridge and temple length in mm. Compare with the numbers on the arm of glasses you own." },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Shop by need */}
      <Section id="needs" eyebrow="Shop by need" title="Lenses for the way you live">
        <Rail label="Shop by need">
          {needs.map((n) => (
            <li key={n.href} className="w-[78vw] max-w-[19rem] shrink-0 snap-start sm:w-[18rem] lg:w-[calc((100%-3.75rem)/4)] lg:max-w-none">
              <Link
                href={n.href}
                className={`group relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-b p-6 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${n.tone}`}
              >
                <span className="flex size-12 items-center justify-center rounded-full bg-surface text-brand shadow-sm">
                  <n.icon size={22} />
                </span>
                <span
                  className="mx-auto w-full max-w-[13rem] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:scale-110 group-hover:-rotate-2"
                  style={n.lens ? lensStyle(n.lens.tint, n.lens.o) : undefined}
                >
                  <FrameDrawing frame={n.frame} idPrefix={`need-${n.title}`} lensVars={!!n.lens} />
                </span>
                <span className="flex items-end justify-between gap-3">
                  <span>
                    <span className="block font-display text-2xl leading-tight">{n.title}</span>
                    <span className="mt-1 block text-sm text-stone">{n.note}</span>
                  </span>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-surface transition-transform group-hover:translate-x-1">
                    <IconArrowRight size={18} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </Rail>
      </Section>

      {/* Lens technology */}
      <section aria-labelledby="tech-heading" className="mx-auto w-full max-w-7xl px-4 py-16 sm:py-24">
        <div className="grid items-end gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-3">
            <Eyebrow>Lens technology</Eyebrow>
            <h2 id="tech-heading" className="font-display text-4xl leading-[1.05] text-balance sm:text-6xl">
              The frame is the look.
              <br />
              <span className="text-brand">The lens is the point.</span>
            </h2>
          </div>
          <div className="flex flex-col items-start gap-4 lg:items-end lg:text-right">
            <p className="max-w-md text-lg text-stone">
              Every pair starts with good lenses. Then choose the upgrade that fits your day, and we&apos;ll tell
              you plainly what each one does.
            </p>
            <Link href="/lenses" className={buttonClass("secondary", "md")}>
              Compare all lenses
            </Link>
          </div>
        </div>
        <ul className="mt-12 grid gap-8 border-y border-line py-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: IconShield, t: "UV protection", b: "On every lens, clear or tinted." },
            { icon: IconLayers, t: "Anti-reflective", b: "Fewer reflections, so people see your eyes." },
            { icon: IconSparkle, t: "Scratch-resistant", b: "A hard coat that keeps lenses clear for longer." },
            { icon: IconDocument, t: "Your prescription", b: "Single vision included, checked before we make it." },
          ].map(({ icon: Icon, t, b }) => (
            <li key={t} className="flex flex-col gap-3">
              <Icon size={28} className="text-brand" />
              <p className="font-display text-2xl">{t}</p>
              <p className="text-stone">{b}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12">
          <SeeThrough />
        </div>
      </section>

      {/* Find your shape */}
      <Section id="shapes" eyebrow="Frames" title="Find your shape">
        <FindYourShape shapes={shapes} />
      </Section>

      {/* Packed with care */}
      <section aria-labelledby="care-heading" className="mx-auto w-full max-w-7xl px-4 py-16 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-panel">
            <Image
              src="/brand/v2/mailer-box.jpg"
              alt="An Eyesthetics box, open, with the glasses wrapped in tissue paper and sealed with a logo sticker"
              width={1600}
              height={1600}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-col gap-6">
            <Eyebrow>From us to you</Eyebrow>
            <h2 id="care-heading" className="font-display text-4xl leading-[1.05] text-balance sm:text-5xl">
              Four steps from browsing to wearing.
            </h2>
            <ol className="flex flex-col gap-5">
              {[
                { t: "Pick a frame", b: "Filter by shape, fit and colour. Every frame lists its exact measurements." },
                { t: "Try it on live", b: "See it on your face at true size, right from the product page." },
                { t: "Choose your lenses", b: "Prescription or not, then any upgrade: photochromic, blue-light or computer." },
                { t: "Send your prescription", b: "Upload it after you pay. We check it, make your lenses and pack your pair." },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand font-display text-lg text-surface">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-lg font-bold">{s.t}</span>
                    <span className="block text-stone">{s.b}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Lens finder */}
      <section aria-labelledby="finder-heading" className="mx-auto w-full max-w-7xl px-4 pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-tint-lilac p-6 sm:p-12">
          <LogoMark className="pointer-events-none absolute -right-10 -bottom-6 w-80 text-brand/10" />
          <Eyebrow>Lens finder</Eyebrow>
          <h2 id="finder-heading" className="mt-2 mb-10 font-display text-4xl text-balance">
            Which lens suits your day? Two questions.
          </h2>
          <LensFinder />
        </div>
      </section>

      {/* Help */}
      <section aria-labelledby="help-heading" className="px-2 sm:px-3">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-ink text-surface">
          <div aria-hidden="true" className="absolute -top-32 -left-20 size-96 rounded-full bg-brand/40 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-6 py-16 sm:px-10 sm:py-20">
            <h2 id="help-heading" className="text-center font-display text-4xl sm:text-5xl">
              How can we help?
            </h2>
            <ul className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                { icon: IconSearchOrder, t: "Find your order", b: "Check progress with your order number and email.", href: "/orders", cta: "Find my order" },
                { icon: IconDocument, t: "Send your prescription", b: "Ordered prescription lenses? Upload a photo or PDF from your order page.", href: "/orders", cta: "Send it now" },
                { icon: IconSparkle, t: "Choose a lens", b: "Two quick questions, one honest suggestion.", href: "/lenses", cta: "Compare lenses" },
              ].map((c) => (
                <li key={c.t}>
                  <Link
                    href={c.href}
                    className="group flex h-full flex-col gap-4 rounded-3xl bg-surface/[0.07] p-6 ring-1 ring-surface/10 transition-colors hover:bg-surface/[0.12] focus-visible:outline-2 focus-visible:outline-surface"
                  >
                    <c.icon size={28} className="text-accent" />
                    <span className="font-display text-2xl">{c.t}</span>
                    <span className="flex-1 text-surface/75">{c.b}</span>
                    <span className="inline-flex items-center gap-2 font-semibold">
                      {c.cta}
                      <IconArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:py-24">
        <Faq items={faqs} id="home-faq" />
      </div>
    </>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-stone uppercase">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
      {children}
    </p>
  );
}

function Section({
  id,
  eyebrow,
  title,
  action,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="mx-auto w-full max-w-7xl px-4 pt-16 sm:pt-24">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 id={`${id}-heading`} className="font-display text-4xl leading-[1.05] sm:text-5xl">
            {title}
          </h2>
        </div>
        {action && (
          <Link
            href={action.href}
            className="group inline-flex shrink-0 items-center gap-1.5 rounded-full px-1 font-semibold focus-visible:outline-2 focus-visible:outline-ink"
          >
            {action.label}
            <IconArrowRight size={18} className="text-accent-strong transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function GlassCard({ children }: { children: ReactNode }) {
  return (
    <div className="relative w-full max-w-lg rounded-[2rem] bg-surface/12 p-8 ring-1 ring-surface/25 backdrop-blur-md sm:p-12">
      {children}
    </div>
  );
}

/** A phone showing a face wearing the frame: illustrates the try-on without a photo. */
function TryOnIllustration({ frame, label }: { frame: ReturnType<typeof frameFor>; label: string }) {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-sm">
      <div className="absolute inset-x-6 -bottom-6 h-10 rounded-full bg-ink/40 blur-2xl" />
      <div className="relative mx-auto aspect-[9/16] w-60 rotate-[4deg] rounded-[2.5rem] border-[9px] border-ink bg-gradient-to-b from-[#f6e6f2] to-[#e6d8f4] shadow-2xl sm:w-64">
        <div className="absolute top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
        <svg viewBox="0 0 200 300" className="absolute inset-0 h-full w-full">
          <ellipse cx="100" cy="300" rx="90" ry="60" className="fill-brand" />
          <rect x="82" y="200" width="36" height="50" rx="12" fill="#7a4a2e" />
          <ellipse cx="100" cy="150" rx="58" ry="72" fill="#8a5636" />
          <path d="M42 130c0-50 30-78 58-78s58 28 58 78c-8-26-30-38-58-38s-50 12-58 38z" fill="#1d1a17" />
          <path d="M88 185q12 8 24 0" stroke="#5a2f1c" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        <div className="absolute top-[45%] left-1/2 w-[72%] -translate-x-1/2 -translate-y-1/2">
          <FrameDrawing frame={frame} idPrefix="hero-tryon" />
        </div>
        <div className="absolute inset-x-5 bottom-5 flex items-center justify-center gap-2 rounded-full bg-surface/95 py-2 text-xs font-semibold text-ink">
          <span className="size-1.5 rounded-full bg-accent motion-safe:animate-pulse" />
          {label}
        </div>
      </div>
    </div>
  );
}

/** A screen with code-like lines and the frame floating in front: the computer-glasses slide. */
function ScreenIllustration({ drawing }: { drawing: ReactNode }) {
  return (
    <div aria-hidden="true" className="relative w-full max-w-lg">
      <div className="relative mx-auto aspect-[16/10] w-[88%] rounded-[1.5rem] border-[10px] border-ink bg-surface p-6 shadow-2xl">
        <div className="flex h-full flex-col gap-3">
          {[80, 60, 92, 45, 70, 55].map((w, i) => (
            <span key={i} className={`h-2.5 rounded-full ${i % 3 === 0 ? "bg-brand/50" : "bg-panel-strong"}`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div className="mx-auto h-6 w-24 bg-ink" />
      <div className="mx-auto h-2 w-44 rounded-full bg-ink" />
      <div className="absolute top-[34%] left-1/2 w-[64%] -translate-x-1/2 motion-safe:animate-float">{drawing}</div>
    </div>
  );
}
