import Link from "@/components/ui/link";

import { Logo } from "@/components/brand/logo";
import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { CATEGORY_LABEL, frameFor, type Category, type Product } from "@/lib/catalogue/products";
import { getProducts } from "@/lib/catalogue/queries";
import { SHAPE_LABEL, type FrameShape } from "@/lib/tryon/frames/catalogue";

import { HeaderShell, type MegaMenu } from "./header-shell";

/**
 * Server part of the header: renders the logo and the mega-menu drawings as
 * HTML (no JS cost), then hands them to the client shell for the interaction.
 */
export async function SiteHeader() {
  const products = await getProducts();
  const menus = (["eyeglasses", "sunglasses"] as const).map((c) => megaMenu(c, products.filter((p) => p.category === c)));

  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-full bg-ink px-4 py-2 text-surface focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-[60]"
      >
        Skip to content
      </a>
      {/* Hidden for now (Tosin, 14 Dec 2026). Remove `hidden` to bring it back. */}
      <p className="relative z-50 hidden bg-ink px-4 py-2 text-center text-[13px] font-medium text-surface">
        <span aria-hidden="true" className="mr-2 inline-block size-1.5 -translate-y-px rounded-full bg-accent" />
        Try any frame on your face, live, from its product page.{" "}
        <Link href="/eyeglasses" className="underline decoration-accent decoration-2 underline-offset-4 hover:decoration-surface">
          Shop eyeglasses
        </Link>
      </p>
      <HeaderShell logo={<Logo lively className="h-7 w-auto sm:h-8" />} menus={menus} />
    </>
  );
}

function megaMenu(category: Category, products: Product[]): MegaMenu {
  const shapes = [...new Map(products.map((p) => [p.geometry.shape, p])).entries()] as [FrameShape, Product][];
  const label = CATEGORY_LABEL[category];
  return {
    id: category,
    label,
    href: `/${category}`,
    panel: (
      <div className="grid gap-8 lg:grid-cols-[1fr_2.2fr_1.3fr]">
        <div className="flex flex-col gap-1">
          <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-stone uppercase">{label}</p>
          <MenuLink href={`/${category}`}>All {label.toLowerCase()}</MenuLink>
          {category === "eyeglasses" ? (
            <>
              <MenuLink href="/lenses/computer-glasses">Computer glasses</MenuLink>
              <MenuLink href="/lenses/photochromic">Photochromic lenses</MenuLink>
              <MenuLink href="/lenses/blue-light">Blue-light filtering</MenuLink>
            </>
          ) : (
            <MenuLink href="/lenses/photochromic">Or try photochromic</MenuLink>
          )}
          <MenuLink href="/lenses">Compare lenses</MenuLink>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-stone uppercase">Shop by shape</p>
          <ul className="grid grid-cols-3 gap-2">
            {shapes.map(([shape, p]) => (
              <li key={shape}>
                <Link
                  href={`/${category}?shape=${shape}`}
                  className="group flex flex-col items-center gap-2 rounded-2xl p-3 transition-colors hover:bg-panel focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <span className="w-full max-w-[7.5rem] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105">
                    <FrameDrawing frame={frameFor(p)} idPrefix={`mm-${category}-${shape}`} />
                  </span>
                  <span className="text-sm font-semibold">{SHAPE_LABEL[shape]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Link
          href={`/${category}`}
          className="group relative flex flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br from-hero-from to-hero-to p-6 text-surface focus-visible:outline-2 focus-visible:outline-ink"
        >
          <span aria-hidden="true" className="absolute -top-6 -right-6 size-32 rounded-full bg-accent/30 blur-2xl transition-transform duration-500 group-hover:scale-125" />
          <span className="text-xs font-semibold tracking-[0.14em] text-surface/80 uppercase">Try before you buy</span>
          <span className="mt-1 font-display text-2xl leading-tight">See any frame on your face, live</span>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">
            Find your frame <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
          </span>
        </Link>
      </div>
    ),
  };
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg px-2 py-1.5 font-semibold transition-colors hover:bg-panel hover:text-brand focus-visible:outline-2 focus-visible:outline-ink"
    >
      {children}
    </Link>
  );
}
