import type { Metadata } from "next";

import { Faq } from "@/components/lenses/faq";
import { Honest, LensHero, PointGrid, Section, ShopStrip } from "@/components/lenses/lens-blocks";
import { PhotochromicDemo } from "@/components/lenses/photochromic-demo";
import { frameFor } from "@/lib/catalogue/products";
import { getLensOption, getProducts } from "@/lib/catalogue/queries";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = {
  title: "Photochromic lenses: clear indoors, dark in the sun",
  description:
    "Photochromic (light-responsive) lenses darken in sunlight and clear indoors. One pair for the office, the road and everything between. Add them to any frame.",
  alternates: { canonical: "/lenses/photochromic" },
};

const FAQ = [
  {
    q: "How fast do photochromic lenses change?",
    a: "They darken within a minute or so of stepping into sunlight. Clearing again indoors takes a few minutes longer. Exact times depend on the lens and the conditions.",
  },
  {
    q: "Do they work in the car?",
    a: "Only a little. Most car windscreens block the UV light that makes the lenses darken, so they stay fairly light behind the glass. If you drive a lot in bright sun, a pair of prescription sunglasses is the better choice for the car.",
  },
  {
    q: "Do they get as dark as sunglasses?",
    a: "In strong sun they get close to a medium sunglass tint. In very hot weather they don't get quite as dark as in cool weather, so for long hours in direct sun, dedicated sunglasses still give the deepest shade.",
  },
  {
    q: "Can I get them with my prescription?",
    a: "Yes. Photochromic is an upgrade on the prescription or non-prescription lenses that come with every frame.",
  },
  {
    q: "Do they protect against UV even when they're clear?",
    a: "The UV protection is part of the lens material, not the tint, so it works whether the lens looks clear or dark.",
  },
];

export default async function PhotochromicPage() {
  const option = await getLensOption("photochromic");
  const eyeglasses = await getProducts("eyeglasses");
  const product = eyeglasses.find((p) => p.slug === "amara") ?? eyeglasses[0];
  return (
    <>
      <LensHero
        eyebrow="Lens upgrade · Photochromic"
        title="Clear inside. Shades outside."
        lede="Photochromic lenses react to the sun's UV light: they darken when you step outside and clear again when you come back in. One pair for the office, the street and the walk between, with no swapping glasses."
        price={option && `Add to any frame for ${formatNaira(option.priceKobo)}`}
        visual={<PhotochromicDemo frame={frameFor(product)} idPrefix="pc-hero" className="w-full max-w-md" />}
      />

      <Section id="why" title="Why so many people choose them">
        <PointGrid
          points={[
            {
              title: "One pair, all day",
              body: "No carrying a second pair, no squinting while you dig for your sunglasses, nothing to leave behind in a taxi.",
            },
            {
              title: "Made for strong sun",
              body: "The sun is strong for most of the year. Lenses that darken on their own take the edge off the glare the moment you step out.",
            },
            {
              title: "UV protection built in",
              body: "Long-term UV exposure is linked to eye conditions such as cataracts. Photochromic lenses block UV whether they look clear or dark.",
            },
            {
              title: "Comfortable indoors",
              body: "Inside, they look and work like ordinary clear lenses, with the anti-reflective coating every pair comes with.",
            },
            {
              title: "Works with your prescription",
              body: "Add photochromic to prescription or non-prescription lenses, on any eyeglasses frame.",
            },
            {
              title: "A softer look outside",
              body: "The tint fades in gradually, so they read as stylish tinted lenses rather than a hard switch to sunglasses.",
            },
          ]}
        />
      </Section>

      <Section id="limits" title="What they won't do">
        <Honest title="Two things to know before you choose">
          <p>
            <strong className="text-ink">Cars:</strong> windscreens block most UV, so the lenses stay
            fairly light while you drive. Keep prescription sunglasses for long drives in bright sun.
          </p>
          <p>
            <strong className="text-ink">Heat:</strong> photochromic lenses get a little less dark in
            very hot weather. They&apos;re great for moving in and out all day; for hours in direct sun,
            sunglasses still win.
          </p>
        </Honest>
      </Section>

      <ShopStrip />

      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <Faq items={FAQ} />
      </div>
    </>
  );
}
