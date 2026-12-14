"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { IconArrowRight, IconClose, IconMenu } from "@/components/ui/icons";

import type { MegaMenu } from "./header-shell";
import { LENS_NAV } from "./nav-config";

type Props = { menus: MegaMenu[]; plainLinks: { href: string; label: string }[]; light: boolean };

/**
 * Phone and tablet menu: a full-screen sheet (native <dialog> for focus
 * trapping and Escape). Big, tappable links; closes on navigation.
 */
export function MobileMenu({ menus, plainLinks, light }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const primary = [...menus.map((m) => ({ href: m.href, label: m.label })), ...plainLinks.filter((l) => !l.href.startsWith("/lenses/"))];
  const linkRow =
    "flex min-h-14 items-center justify-between border-b border-line font-display text-3xl aria-[current=page]:text-brand focus-visible:outline-2 focus-visible:outline-ink";

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`inline-flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 ${
          light ? "hover:bg-surface/15 focus-visible:outline-surface" : "hover:bg-panel focus-visible:outline-ink"
        }`}
      >
        <span className="sr-only">Menu</span>
        <IconMenu size={22} />
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => {
          setOpen(false);
          buttonRef.current?.focus();
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-surface p-0 text-ink backdrop:bg-ink/40"
      >
        {open && (
          <div className="flex min-h-full flex-col px-5 pt-5 pb-10 motion-safe:animate-[reveal_260ms_var(--ease-out)]">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex size-11 items-center justify-center rounded-full bg-panel focus-visible:outline-2 focus-visible:outline-ink"
              >
                <span className="sr-only">Close menu</span>
                <IconClose size={22} />
              </button>
            </div>
            <nav aria-label="Menu" className="mt-4 flex flex-col gap-10">
              <ul>
                {primary.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={pathname === l.href ? "page" : undefined} className={linkRow}>
                      {l.label}
                      <IconArrowRight size={22} className="text-brand" />
                    </Link>
                  </li>
                ))}
              </ul>
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] text-stone uppercase">Lenses</p>
                <ul className="mt-3 flex flex-col">
                  {LENS_NAV.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={pathname === l.href ? "page" : undefined}
                        className="flex min-h-11 items-center text-lg font-semibold aria-[current=page]:text-brand"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid gap-3">
                <Link
                  href="/account"
                  className="rounded-3xl bg-gradient-to-br from-hero-from to-hero-to p-6 font-semibold text-surface focus-visible:outline-2 focus-visible:outline-ink"
                >
                  Your account
                  <span className="mt-1 block text-sm font-medium text-surface/85">Orders, favourites, saved details and picks for you</span>
                </Link>
                <Link href="/orders" className="rounded-3xl border border-line p-5 font-semibold focus-visible:outline-2 focus-visible:outline-ink">
                  Ordered as a guest?
                  <span className="mt-1 block text-sm font-medium text-stone">Find your order or send your prescription</span>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </dialog>
    </div>
  );
}
