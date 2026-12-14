import type { Metadata } from "next";
import Link from "@/components/ui/link";

import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { Faq } from "@/components/lenses/faq";
import { Honest, LensHero, PointGrid, ScreenHabits, Section, ShopStrip } from "@/components/lenses/lens-blocks";
import { frameFor } from "@/lib/catalogue/products";
import { getLensOption, getProducts } from "@/lib/catalogue/queries";
import { lensStyle } from "@/lib/frames/drawing";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = {
  title: "Blue-light filtering lenses: what they do and don't do",
  description:
    "Blue-light filtering lenses filter part of the blue light from screens and LED lighting. Here's what they do, what the research says, and how to make long screen days easier.",
  alternates: { canonical: "/lenses/blue-light" },
};

const FAQ = [
  {
    q: "Will blue-light glasses stop my eyes feeling tired?",
    a: "Research so far hasn't shown that they reduce eye strain from computer work (Cochrane review, 2023). Tired eyes at a screen usually come from focusing up close for hours, blinking less and glare. The screen habits on this page and an up-to-date prescription help most.",
  },
  {
    q: "Do they help with sleep?",
    a: "The evidence is mixed: some studies found better sleep scores and others found no difference. We don't promise better sleep.",
  },
  {
    q: "Is the blue light from screens damaging my eyes?",
    a: "There's no good evidence that the light from phones and computers damages the eyes. Screens give off far less blue light than daylight.",
  },
  {
    q: "So why would I choose them?",
    a: "Because you like them. Many people prefer the slightly warmer, softer look of screens and LED lights through a filtering lens, especially in the evening. Pair them with the anti-reflective coating every pair has for a calm, glare-free desk setup.",
  },
  {
    q: "Do they change how colours look?",
    a: "Slightly. You may notice a faint warm cast, or a faint blue reflection on the lens surface. Most people stop noticing within a day or two.",
  },
];

export default async function BlueLightPage() {
  const option = await getLensOption("blue-light");
  const eyeglasses = await getProducts("eyeglasses");
  const product = eyeglasses.find((p) => p.slug === "adaeze") ?? eyeglasses[0];
  return (
    <>
      <LensHero
        eyebrow="Lens upgrade · Blue-light filtering"
        title="For long screen days, if you like the feel."
        lede="Blue-light filtering lenses filter part of the blue light from screens and LED lighting and give the world a soft, slightly warm cast. Plenty of people love them for evenings on the laptop. We'll also tell you straight what they can and can't do."
        price={option && `Add to any frame for ${formatNaira(option.priceKobo)}`}
        tone="bg-tint-sand"
        visual={
          <div className="w-full max-w-md" style={lensStyle("#efe0a6", 0.32)}>
            <FrameDrawing frame={frameFor(product)} idPrefix="bl-hero" lensVars />
          </div>
        }
      />

      <Section id="why" title="Why people choose them">
        <PointGrid
          points={[
            {
              title: "A warmer, softer screen",
              body: "Many people find white screens and LED lights look gentler through a filtering lens, especially late in the evening.",
            },
            {
              title: "Built for the desk",
              body: "Together with the anti-reflective coating on every pair, they make a calm setup for long days at a screen.",
            },
            {
              title: "No prescription needed",
              body: "Have them with your prescription, or as non-prescription lenses if your eyesight is fine.",
            },
          ]}
        />
      </Section>

      <Section id="research" title="What the research says">
        <Honest title="We won't promise less eye strain or better sleep">
          <p>
            A 2023 Cochrane review of 17 trials found that blue-light filtering lenses may not
            reduce short-term eye strain from computer work. Results on sleep were mixed, and no
            study showed they protect the eye from damage.
          </p>
          <p>
            So choose them because you like how they feel, not out of worry. If your eyes get
            tired at a screen, the habits below help more, and if you lean in to read, look at{" "}
            <Link href="/lenses/computer-glasses" className="font-medium text-ink underline underline-offset-4">
              computer glasses
            </Link>
            .
          </p>
        </Honest>
      </Section>

      <Section id="habits" title="Five habits that make screen days easier">
        <ScreenHabits />
      </Section>

      <ShopStrip />

      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <Faq items={FAQ} />
      </div>
    </>
  );
}
