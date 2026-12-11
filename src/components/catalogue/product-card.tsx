import { frameFor, productPath, type Product } from "@/lib/catalogue/products";
import { formatNaira } from "@/lib/money";
import { SHAPE_LABEL } from "@/lib/tryon/frames/catalogue";

import { FrameDrawing } from "./frame-drawing";
import { ProductCardView } from "./product-card-view";

type Props = {
  product: Product;
  headingLevel?: "h2" | "h3";
  /** Card background tint. */
  tone?: "panel" | "peach" | "lilac" | "sky" | "sand";
};

/** Server part: renders every colourway's drawing; the client view switches between them. */
export function ProductCard({ product, headingLevel = "h3", tone = "panel" }: Props) {
  return (
    <ProductCardView
      href={productPath(product)}
      name={product.name}
      headingLevel={headingLevel}
      tone={tone}
      meta={SHAPE_LABEL[product.geometry.shape]}
      price={formatNaira(product.priceKobo)}
      colourways={product.colourways.map((c) => ({
        id: c.id,
        name: c.name,
        swatch: c.swatch,
        drawing: (
          <FrameDrawing frame={frameFor(product, c)} idPrefix={`card-${product.slug}-${c.id}`} />
        ),
      }))}
    />
  );
}
