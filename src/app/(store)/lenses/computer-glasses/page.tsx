import type { Metadata } from "next";

import { Faq } from "@/components/lenses/faq";
import {
  DistanceDiagram,
  Honest,
  LensHero,
  PointGrid,
  ScreenHabits,
  Section,
  ShopStrip,
} from "@/components/lenses/lens-blocks";
import { getLensOption } from "@/lib/catalogue/queries";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = {
  title: "Computer glasses: lenses focused at screen distance",
  description:
    "Computer glasses focus at the distance of your laptop or monitor, so you stop leaning in. Who they're for, how they work, and screen habits that help.",
  alternates: { canonical: "/lenses/computer-glasses" },
};

const FAQ = [
  {
    q: "Who are computer glasses for?",
    a: "Mostly people from around 40 who find screens harder to focus on than they used to. That's presbyopia, the natural stiffening of the eye's lens with age. They also suit anyone who wants a dedicated pair for long days at a desk.",
  },
  {
    q: "How are they different from reading glasses?",
    a: "Reading glasses focus at about 40 cm, the distance of a book or phone. A laptop or monitor sits further away, at 50 to 80 cm, so with readers you end up leaning in. Computer lenses are focused for that middle distance.",
  },
  {
    q: "Can I wear them all day?",
    a: "They're made for the desk. Far-away things will look a little blurred through them, so most people keep their everyday glasses for walking about and driving.",
  },
  {
    q: "What prescription do I need?",
    a: "A recent prescription from an optometrist. Ask about an intermediate or 'computer' power, or send us your current prescription and we'll confirm the screen-distance power with you before your lenses are made.",
  },
  {
    q: "Do they include blue-light filtering?",
    a: "Not by default. Every pair has an anti-reflective coating, which cuts glare from screens and lights. You can add blue-light filtering if you like the feel.",
  },
];

export default async function ComputerGlassesPage() {
  const option = await getLensOption("computer");
  return (
    <>
      <LensHero
        eyebrow="Lens upgrade · Computer glasses"
        title="Stop leaning in to your screen."
        lede="If you push your glasses up, tilt your head back or lean towards the laptop to read, your eyes are telling you something. Computer lenses are focused at screen distance, so the words are sharp where they already are."
        price={option && `Add to any frame for ${formatNaira(option.priceKobo)}`}
        tone="bg-tint-sky"
        visual={<DistanceDiagram />}
      />

      <Section id="signs" title="Signs computer glasses could help">
        <PointGrid
          points={[
            { title: "You lean in", body: "You move closer to the screen, or push the laptop away and squint." },
            { title: "You tilt your head", body: "With varifocals or readers, you tip your chin up to find the sharp spot." },
            { title: "You're 40 or over", body: "Focusing up close gets harder with age for everyone. It's normal and easy to correct." },
            { title: "Your neck aches", body: "Craning forward for hours to see clearly puts strain on your neck and shoulders." },
            { title: "Text swims by afternoon", body: "Focus that's fine in the morning but drifts by 4pm is common at screen distance." },
            { title: "You switch glasses", body: "Readers for the phone, distance pair for meetings, nothing quite right for the monitor." },
          ]}
        />
      </Section>

      <Section id="honest" title="Who they're not for">
        <Honest title="If you're under 40 with comfortable vision, you probably don't need them">
          <p>
            Younger eyes usually focus at screen distance without help. If screens feel tiring,
            start with the habits below and an eye test: an out-of-date prescription is a common
            cause.
          </p>
        </Honest>
      </Section>

      <Section id="habits" title="Five habits that make screen days easier">
        <ScreenHabits />
      </Section>

      <ShopStrip title="Pick a frame for your desk" />

      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <Faq items={FAQ} />
      </div>
    </>
  );
}
