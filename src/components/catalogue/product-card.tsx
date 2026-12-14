import { CATEGORY_LABEL, frameFor, productPath, type Product } from "@/lib/catalogue/products";
import { formatNaira } from "@/lib/money";
import { SHAPE_LABEL } from "@/lib/tryon/frames/catalogue";

import { FrameDrawing } from "./frame-drawing";
import { ProductCardView } from "./product-card-view";

type Props = {
  product: Product;
  headingLevel?: "h2" | "h3";
  /** Card background tint. */
  tone?: "panel" | "peach" | "lilac" | "sky" | "sand";
  /** A short line under the card, e.g. why it was suggested. */
  note?: string;
};

/** Server part: renders every colourway's drawing; the client view switches between them. */
export function ProductCard({ product, headingLevel = "h3", tone = "panel", note }: Props) {
  const badges: string[] = [];
  if (product.featured) badges.push("Featured");
  if (product.category === "sunglasses") badges.push("UV-blocking");
  return (
    <ProductCardView
      href={productPath(product)}
      category={product.category}
      slug={product.slug}
      name={product.name}
      headingLevel={headingLevel}
      tone={tone}
      badges={badges}
      note={note}
      meta={`${SHAPE_LABEL[product.geometry.shape]} ${CATEGORY_LABEL[product.category].toLowerCase()}`}
      price={formatNaira(product.priceKobo)}
      colourways={product.colourways.map((c) => ({
        id: c.id,
        name: c.name,
        swatch: c.swatch,
        drawing: <FrameDrawing frame={frameFor(product, c)} idPrefix={`card-${product.slug}-${c.id}`} />,
      }))}
    />
  );
}
