import { Suspense } from "react";

import {
  ProductPage,
  ProductSkeleton,
  productMetadata,
  productStaticParams,
} from "../../_catalogue/product-page";

export function generateStaticParams() {
  return productStaticParams("sunglasses");
}

export async function generateMetadata({ params }: PageProps<"/sunglasses/[slug]">) {
  return productMetadata("sunglasses", (await params).slug);
}

// The URL is read inside <Suspense>, so one prefetched shell serves every frame link.
export default function Page({ params }: PageProps<"/sunglasses/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      {params.then(({ slug }) => (
        <ProductPage category="sunglasses" slug={slug} />
      ))}
    </Suspense>
  );
}
