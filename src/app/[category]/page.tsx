import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductBrowser, type FilterGroup } from "@/components/catalogue/product-browser";
import { ProductCard } from "@/components/catalogue/product-card";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  COLOUR_FAMILY_LABEL,
  FIT_LABEL,
  MATERIAL_LABEL,
  fitFor,
  getProducts,
  materialOf,
  type Category,
  type ColourFamily,
} from "@/lib/catalogue/products";
import { SHAPE_LABEL, type FrameShape } from "@/lib/tryon/frames/catalogue";

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }));
}

const COPY: Record<Category, { title: string; intro: string; description: string }> = {
  eyeglasses: {
    title: "Eyeglasses",
    intro:
      "Every pair comes with prescription lenses, anti-reflective and scratch-resistant coatings, and UV protection. Upgrade to photochromic, blue-light filtering or computer lenses on any frame.",
    description:
      "Shop prescription eyeglasses in Nigeria. Try every frame on live at true size, and add photochromic, blue-light filtering or computer lenses.",
  },
  sunglasses: {
    title: "Sunglasses",
    intro:
      "Tinted lenses that block UV, in frames built for a strong sun all year. Available with your prescription.",
    description:
      "Shop sunglasses in Nigeria, with or without a prescription. Try every pair on live at true size before you buy.",
  },
};

const isCategory = (c: string): c is Category => (CATEGORIES as string[]).includes(c);

export async function generateMetadata({ params }: PageProps<"/[category]">): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  return {
    title: COPY[category].title,
    description: COPY[category].description,
    alternates: { canonical: `/${category}` },
  };
}

const TONES = ["peach", "lilac", "sky", "sand"] as const;

export default async function CategoryPage({ params }: PageProps<"/[category]">) {
  const { category } = await params;
  if (!isCategory(category)) notFound();

  const products = getProducts(category);
  const values = <T extends string>(list: T[]) => [...new Set(list)];
  const shapes = values(products.map((p) => p.geometry.shape));
  const fits = (["narrow", "medium", "wide"] as const).filter((f) => products.some((p) => fitFor(p) === f));
  const materials = values(products.map(materialOf));
  const families = values(products.flatMap((p) => p.colourways.map((c) => c.family)));

  const groups: FilterGroup[] = [
    { key: "shape", label: "Shape", options: shapes.map((s: FrameShape) => ({ value: s, label: SHAPE_LABEL[s] })) },
    { key: "fit", label: "Fit", options: fits.map((f) => ({ value: f, label: FIT_LABEL[f] })) },
    { key: "material", label: "Material", options: materials.map((m) => ({ value: m, label: MATERIAL_LABEL[m] })) },
    { key: "colour", label: "Colour", options: families.map((c: ColourFamily) => ({ value: c, label: COLOUR_FAMILY_LABEL[c] })) },
  ].filter((g) => g.options.length > 1);

  const other = category === "eyeglasses" ? "sunglasses" : "eyeglasses";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-14">
      <header className="flex flex-col gap-4">
        <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">{COPY[category].title}</h1>
        <p className="max-w-2xl text-lg text-stone">{COPY[category].intro}</p>
        <p className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          {category === "eyeglasses" ? (
            <>
              <Link href="/lenses/photochromic" className="underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink">
                Photochromic lenses
              </Link>
              <Link href="/lenses/computer-glasses" className="underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink">
                Computer glasses
              </Link>
            </>
          ) : null}
          <Link href={`/${other}`} className="underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink">
            Shop {CATEGORY_LABEL[other].toLowerCase()}
          </Link>
        </p>
      </header>

      <div className="mt-10">
        <ProductBrowser
          groups={groups}
          items={products.map((p, i) => ({
            slug: p.slug,
            facets: {
              shape: [p.geometry.shape],
              fit: [fitFor(p)],
              material: [materialOf(p)],
              colour: p.colourways.map((c) => c.family),
            },
            card: <ProductCard product={p} headingLevel="h2" tone={TONES[i % TONES.length]} />,
          }))}
        />
      </div>
    </div>
  );
}
