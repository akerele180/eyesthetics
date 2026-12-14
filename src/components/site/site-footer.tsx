import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { IconCamera, IconDocument, IconLock, IconShield } from "@/components/ui/icons";

import { LENS_NAV, MAIN_NAV } from "./nav-config";

const linkClass =
  "rounded-sm text-surface/80 transition-colors hover:text-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface";

const COLUMNS = [
  { title: "Shop", links: MAIN_NAV.filter((l) => !l.href.startsWith("/lenses")) },
  { title: "Lenses", links: LENS_NAV },
  {
    title: "Help",
    links: [
      { href: "/orders", label: "Find your order" },
      { href: "/orders", label: "Send your prescription" },
    ],
  },
];

/** Only promises the shop already keeps (see CONTEXT.md before adding delivery or returns claims). */
const PROMISES = [
  { icon: IconCamera, label: "Try on live, at true size" },
  { icon: IconDocument, label: "Prescriptions checked before we make your lenses" },
  { icon: IconShield, label: "UV protection on every pair" },
  { icon: IconLock, label: "Secure payment with Paystack" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-ink text-surface">
      <div className="border-b border-surface/10">
        <ul className="mx-auto grid w-full max-w-7xl gap-x-8 gap-y-4 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 text-sm font-medium text-surface/90">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface/10 text-accent">
                <Icon size={20} />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="flex max-w-sm flex-col gap-5">
          <Logo className="h-9 w-auto self-start text-surface" />
          <p className="font-display text-2xl leading-snug">Eyewear that looks good and sees well.</p>
          <p className="text-surface/75">
            Frames you can try on live, lenses for sun and screens, and prescriptions checked by us. Your camera
            video never leaves your device.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-[0.14em] text-surface/60 uppercase">{col.title}</p>
            {col.links.map((l) => (
              <Link key={l.href + l.label} href={l.href} className={linkClass}>
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="border-t border-surface/10">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-surface/60">
          <p>© Eyesthetics</p>
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            Made for Nigeria
          </p>
        </div>
      </div>
    </footer>
  );
}
