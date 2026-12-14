import Image from "next/image";
import Link from "next/link";

import { LENS_NAV, MAIN_NAV } from "./nav-config";

const linkClass =
  "rounded-sm text-surface/85 underline-offset-4 hover:text-surface hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface";

const COLUMNS = [
  { title: "Shop", links: MAIN_NAV.filter((l) => !l.href.startsWith("/lenses")) },
  { title: "Lenses", links: LENS_NAV },
  { title: "Help", links: [{ href: "/orders", label: "Find your order" }] },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-ink text-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="flex max-w-sm flex-col gap-4">
          <Image
            src="/brand/eyesthetics-icon.svg"
            alt=""
            width={13683}
            height={4000}
            className="h-8 w-auto self-start rounded bg-surface px-2 py-1"
          />
          <p className="font-serif text-2xl leading-snug">
            Where the look of your glasses meets what your eyes need.
          </p>
          <p className="text-surface/80">
            Try frames on live, at true size. Your camera video never leaves your device.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <p className="text-sm font-medium tracking-wide text-surface/70 uppercase">
              {col.title}
            </p>
            {col.links.map((l) => (
              <Link key={l.href + l.label} href={l.href} className={linkClass}>
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="border-t border-surface/15">
        <p className="mx-auto w-full max-w-6xl px-4 py-5 text-sm text-surface/70">
          © Eyesthetics
        </p>
      </div>
    </footer>
  );
}
