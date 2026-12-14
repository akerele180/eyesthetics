"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { AccountLink } from "@/components/account/account-link";
import { CartLink } from "@/components/cart/cart-link";
import { IconChevronDown } from "@/components/ui/icons";

import { MobileMenu } from "./mobile-menu";

export type MegaMenu = { id: string; label: string; href: string; panel: ReactNode };

const PLAIN_LINKS = [
  { href: "/lenses/computer-glasses", label: "Computer glasses" },
  { href: "/lenses", label: "Lenses" },
];

/**
 * Floating header. On the home page it sits over the purple hero as glass pills
 * with light text; once you scroll (or on any other page) it becomes a solid
 * light bar. Desktop mega menus open on hover or click, close on Escape, on
 * leaving, or on navigation; each trigger is a real button with aria-expanded.
 */
export function HeaderShell({ logo, menus }: { logo: ReactNode; menus: MegaMenu[] }) {
  const pathname = usePathname();
  const overHero = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on navigation (adjusting state during render: React's pattern for resets).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpenId(null);
  }

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        triggers.current[openId]?.focus();
        setOpenId(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openId]);

  const openSoon = useCallback((id: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenId(id);
  }, []);
  const closeSoon = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenId(null), 160);
  }, []);

  const light = overHero && !scrolled && !openId; // light text over the hero
  const pill = light
    ? "border-surface/25 bg-surface/10 text-surface backdrop-blur-md"
    : "border-line bg-surface/85 text-ink backdrop-blur-md shadow-[0_8px_30px_-12px_rgb(45_27_78/0.25)]";
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 ${
        // Once scrolled, a frosted bar so the logo (outside the pills) never sits on page content.
        scrolled ? "bg-surface/85 shadow-[0_8px_30px_-20px_rgb(45_27_78/0.35)] backdrop-blur-md" : ""
      }`}
      onMouseLeave={closeSoon}
    >
      <div className="mx-auto grid h-[76px] w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4">
        {/* Left: logo */}
        <Link
          href="/"
          aria-label="Eyesthetics home"
          className={`col-start-1 justify-self-start rounded-lg transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 ${light ? "text-surface focus-visible:outline-surface" : "text-ink focus-visible:outline-ink"}`}
        >
          {logo}
        </Link>

        {/* Centre: desktop navigation pill */}
        <nav aria-label="Main" className="hidden justify-self-center lg:block">
          <ul className={`flex w-fit items-center gap-0.5 rounded-full border p-1 transition-colors duration-300 ${pill}`}>
            {menus.map((m) => {
              const open = openId === m.id;
              return (
                <li key={m.id} onMouseEnter={() => openSoon(m.id)}>
                  <button
                    ref={(el) => {
                      triggers.current[m.id] = el;
                    }}
                    type="button"
                    aria-expanded={open}
                    aria-controls={`mega-${m.id}`}
                    onClick={() => setOpenId(open ? null : m.id)}
                    className={`inline-flex min-h-10 items-center gap-1 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 ${
                      light ? "hover:bg-surface/15 focus-visible:outline-surface" : "hover:bg-panel focus-visible:outline-ink"
                    } ${open || isCurrent(m.href) ? (light ? "bg-surface/15" : "bg-panel") : ""}`}
                  >
                    {m.label}
                    <IconChevronDown size={16} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                  </button>
                </li>
              );
            })}
            {PLAIN_LINKS.map((l) => (
              <li key={l.href} onMouseEnter={closeSoon}>
                <Link
                  href={l.href}
                  aria-current={isCurrent(l.href) ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 ${
                    light ? "hover:bg-surface/15 focus-visible:outline-surface aria-[current=page]:bg-surface/15" : "hover:bg-panel focus-visible:outline-ink aria-[current=page]:bg-panel"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Right: account, bag and (phones) menu */}
        <div className={`col-start-3 flex items-center gap-0.5 justify-self-end rounded-full border p-1 transition-colors duration-300 ${pill}`}>
          <AccountLink light={light} />
          <CartLink light={light} />
          <MobileMenu menus={menus} plainLinks={PLAIN_LINKS} light={light} />
        </div>
      </div>

      {/* Mega menu panels (desktop) */}
      {menus.map((m) => (
        <div
          key={m.id}
          id={`mega-${m.id}`}
          hidden={openId !== m.id}
          onMouseEnter={() => openSoon(m.id)}
          className="absolute inset-x-0 top-full hidden px-4 lg:block"
        >
          <div className="mx-auto mt-1 max-w-7xl rounded-[2rem] border border-line bg-surface/95 p-8 text-ink shadow-[0_30px_80px_-30px_rgb(45_27_78/0.35)] backdrop-blur-xl motion-safe:animate-[reveal_220ms_var(--ease-out)]">
            {m.panel}
          </div>
        </div>
      ))}
    </header>
  );
}
