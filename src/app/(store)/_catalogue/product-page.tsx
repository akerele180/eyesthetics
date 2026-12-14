/** Product page shared by /eyeglasses/[slug] and /sunglasses/[slug]. */

import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { ProductCard } from "@/components/catalogue/product-card";
import { ProductView } from "@/components/product/product-view";
import { CLEAR_PREVIEW } from "@/lib/catalogue/lenses";
import {
  CATEGORY_LABEL,
  FIT_LABEL,
  fitFor,
  frameFor,
  frameWidth,
  productPath,
  type Category,
} from "@/lib/catalogue/products";
import { getLensOptions, getProduct, getProducts } from "@/lib/catalogue/queries";
import { formatNaira, koboToDecimal } from "@/lib/money";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { frameSizeLabel, SHAPE_LABEL } from "@/lib/tryon/frames/catalogue";

export async function productStaticParams(category: Category) {
  const products = await getProducts(category);
  return products.map((p) => ({ slug: p.slug }));
}

const productImage = (path: string) => `${path}/image.png`;

export async function productMetadata(category: Category, slug: string): Promise<Metadata> {
  const product = await getProduct(category, slug);
  if (!product) return {};
  const path = productPath(product);
  // e.g. "Adaeze rectangle glasses", "Kola aviator sunglasses"
  const kind = product.category === "sunglasses" ? "sunglasses" : "glasses";
  return {
    title: `${product.name} ${SHAPE_LABEL[product.geometry.shape].toLowerCase()} ${kind}`,
    description: `${product.summary} From ${formatNaira(product.priceKobo)} with lenses. Try it on live at true size.`,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title: `${product.name} · ${SITE_NAME}`,
      description: product.summary,
      images: [{ url: productImage(path), width: 1200, height: 630, alt: product.name }],
    },
  };
}

/** JSON.stringify doesn't escape "<", so a value could close the script tag. */
const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

export async function ProductPage({ category, slug }: { category: Category; slug: string }) {
  const product = await getProduct(category, slug);
  if (!product) notFound();
  const lensOptions = await getLensOptions();

  const path = productPath(product);
  const url = absoluteUrl(path);
  const base = frameFor(product);
  const isEyeglasses = product.category === "eyeglasses";
  const categoryLabel = CATEGORY_LABEL[product.category];

  const productLd = {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    name: product.name,
    description: product.description,
    productGroupID: product.slug,
    variesBy: ["https://schema.org/color"],
    brand: { "@type": "Brand", name: SITE_NAME },
    hasVariant: product.colourways.map((c) => ({
      "@type": "Product",
      name: `${product.name}, ${c.name}`,
      sku: `${product.slug}-${c.id}`,
      color: c.name,
      image: absoluteUrl(productImage(path)),
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: "NGN",
        price: koboToDecimal(product.priceKobo),
        // Placeholder until stock lives in the database (build step 3).
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
      },
    })),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: categoryLabel, item: absoluteUrl(`/${product.category}`) },
      { "@type": "ListItem", position: 2, name: product.name, item: url },
    ],
  };

  const measurements = [
    { label: "Lens width", value: base.lensWidth },
    { label: "Bridge", value: base.bridge },
    { label: "Temple length", value: base.templeLength },
    { label: "Lens height", value: base.lensHeight },
  ];
  const related = (await getProducts(product.category)).filter((p) => p.slug !== product.slug).slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd)} />

      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-stone">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              href={`/${product.category}`}
              className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {categoryLabel}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <ProductView
        name={product.name}
        eyebrow={`${categoryLabel} · ${SHAPE_LABEL[product.geometry.shape]}`}
        price={formatNaira(product.priceKobo)}
        priceNote={
          isEyeglasses
            ? "Includes prescription or non-prescription lenses."
            : "Includes tinted UV lenses. Prescription available."
        }
        fit={{ label: FIT_LABEL[fitFor(product)], widthMm: frameWidth(product) }}
        buy={{
          category: product.category,
          productSlug: product.slug,
          framePriceKobo: product.priceKobo,
          lensOptions: lensOptions.map((l) => ({ id: l.id, name: l.name, priceKobo: l.priceKobo, pitch: l.pitch, href: l.href })),
        }}
        colourways={product.colourways.map((c) => {
          const frame = frameFor(product, c);
          return {
            id: c.id,
            name: c.name,
            swatch: c.swatch,
            frame,
            drawing: (
              <FrameDrawing
                frame={frame}
                idPrefix={`pdp-${c.id}`}
                title={`${product.name} in ${c.name.toLowerCase()}, front view`}
                lensVars
              />
            ),
          };
        })}
        lensPreviews={
          isEyeglasses
            ? [
                { id: "clear", ...CLEAR_PREVIEW },
                ...lensOptions.filter((l) => l.id !== "computer").map((l) => ({ id: l.id, ...l.preview })),
              ]
            : []
        }
        upgrades={
          isEyeglasses
            ? lensOptions.map((l) => ({
                id: l.id,
                name: l.name,
                price: `+${formatNaira(l.priceKobo)}`,
                pitch: l.pitch,
                href: l.href,
              }))
            : []
        }
        included={
          isEyeglasses
            ? ["Anti-reflective coating", "Scratch-resistant finish", "UV protection", "Your prescription"]
            : ["UV-blocking tinted lenses", "Scratch-resistant finish", "Hard case", "Prescription available"]
        }
        details={
          <>
            <section aria-labelledby="details-heading" className="flex flex-col gap-3">
              <h2 id="details-heading" className="font-display text-3xl tracking-tight">
                About {product.name}
              </h2>
              <p className="max-w-prose text-lg text-stone">{product.description}</p>
            </section>
            <section aria-labelledby="size-heading" className="flex flex-col gap-4">
              <h2 id="size-heading" className="font-display text-3xl tracking-tight">
                Measurements
              </h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {measurements.map((m) => (
                  <div key={m.label} className="rounded-2xl bg-panel p-4">
                    <dt className="text-sm text-stone">{m.label}</dt>
                    <dd className="mt-1 text-xl font-medium">{m.value} mm</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm text-stone">
                Compare with the numbers on the arm of glasses you already own: {frameSizeLabel(base)}{" "}
                is lens width, bridge and temple length.
              </p>
            </section>
          </>
        }
      />

      {isEyeglasses && (
        <section
          aria-labelledby="lenses-heading"
          className="mt-20 grid items-center gap-8 overflow-hidden rounded-3xl bg-ink p-8 text-surface sm:p-12 lg:grid-cols-2"
        >
          <div className="flex flex-col gap-4">
            <h2 id="lenses-heading" className="font-display text-3xl tracking-tight sm:text-4xl">
              The frame is the look. The lens is the point.
            </h2>
            <p className="text-surface/85">
              Add photochromic lenses for one pair that works indoors and out, or computer
              lenses if screens are your day. Every pair already has anti-reflective coating
              and UV protection.
            </p>
            <Link
              href="/lenses"
              className="w-fit rounded-full bg-surface px-6 py-3 font-medium text-ink hover:bg-surface/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface"
            >
              Compare lenses
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {lensOptions.map((l) => (
              <li key={l.id} className="rounded-2xl bg-surface/10 p-4">
                <p className="font-medium">{l.shortName}</p>
                <p className="mt-1 text-sm text-surface/80">{l.pitch}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-20">
          <h2 id="related-heading" className="font-display text-3xl tracking-tight">
            You might also like
          </h2>
          <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p, i) => (
              <ProductCard key={p.slug} product={p} tone={(["peach", "lilac", "sky"] as const)[i % 3]} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * Placeholder while a product streams in during in-site navigation (the route
 * reads its URL inside <Suspense>, so one prefetched shell serves every frame).
 */
export function ProductSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-10">
      <span className="sr-only">Loading frame</span>
      <div className="mb-6 h-4 w-40 rounded bg-panel" />
      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-x-14">
        <div className="aspect-[4/3] rounded-3xl bg-panel motion-safe:animate-pulse" />
        <div className="flex flex-col gap-4">
          <div className="h-4 w-32 rounded bg-panel" />
          <div className="h-12 w-48 rounded bg-panel" />
          <div className="h-6 w-24 rounded bg-panel" />
          <div className="mt-6 h-12 w-full rounded-full bg-panel" />
          <div className="h-12 w-full rounded-full bg-panel" />
        </div>
      </div>
    </div>
  );
}
