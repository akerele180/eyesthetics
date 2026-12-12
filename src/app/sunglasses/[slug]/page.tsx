import { ProductPage, productMetadata, productStaticParams } from "../../_catalogue/product-page";

export function generateStaticParams() {
  return productStaticParams("sunglasses");
}

export async function generateMetadata({ params }: PageProps<"/sunglasses/[slug]">) {
  return productMetadata("sunglasses", (await params).slug);
}

export default async function Page({ params }: PageProps<"/sunglasses/[slug]">) {
  return <ProductPage category="sunglasses" slug={(await params).slug} />;
}
