"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { MAIN_NAV } from "./nav-config";

/** Desktop links. The current section gets aria-current and an underline, not colour alone. */
export function NavLinks() {
  const pathname = usePathname();
  // Most specific match wins, so /lenses/computer-glasses marks "Computer glasses", not "Lenses".
  const current = MAIN_NAV.filter(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  ).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <ul className="hidden items-center gap-1 lg:flex">
      {MAIN_NAV.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={href}
            aria-current={current === href ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full px-4 font-medium decoration-accent decoration-2 underline-offset-[6px] hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-[current=page]:underline"
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
