import Image from "next/image";
import Link from "next/link";

import { CartLink } from "@/components/cart/cart-link";

import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-full bg-ink px-4 py-2 text-surface focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-50"
      >
        Skip to content
      </a>
      <p className="bg-ink px-4 py-2 text-center text-sm text-surface">
        Try any frame on your face, live, from its product page.{" "}
        <Link
          href="/eyeglasses"
          className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface"
        >
          Shop eyeglasses
        </Link>
      </p>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
          <Link
            href="/"
            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            <Image
              src="/brand/eyesthetics-wordmark.svg"
              alt="Eyesthetics home"
              width={11874}
              height={4067}
              priority
              className="h-10 w-auto"
            />
          </Link>
          <div className="flex items-center gap-1">
            <nav aria-label="Main" className="flex items-center">
              <NavLinks />
            </nav>
            <CartLink />
            <MobileMenu />
          </div>
        </div>
      </header>
    </>
  );
}
