import { Suspense } from "react";

import {
  ProductPage,
  ProductSkeleton,
  productMetadata,
  productStaticParams,
} from "../../_catalogue/product-page";

export function generateStaticParams() {
  return productStaticParams("eyeglasses");
}

export async function generateMetadata({ params }: PageProps<"/eyeglasses/[slug]">) {
  return productMetadata("eyeglasses", (await params).slug);
}

// The URL is read inside <Suspense>, so one prefetched shell serves every frame link.
export default function Page({ params }: PageProps<"/eyeglasses/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      {params.then(({ slug }) => (
        <ProductPage category="eyeglasses" slug={slug} />
      ))}
    </Suspense>
  );
}
