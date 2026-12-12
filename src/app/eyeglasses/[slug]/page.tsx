import { ProductPage, productMetadata, productStaticParams } from "../../_catalogue/product-page";

export function generateStaticParams() {
  return productStaticParams("eyeglasses");
}

export async function generateMetadata({ params }: PageProps<"/eyeglasses/[slug]">) {
  return productMetadata("eyeglasses", (await params).slug);
}

export default async function Page({ params }: PageProps<"/eyeglasses/[slug]">) {
  return <ProductPage category="eyeglasses" slug={(await params).slug} />;
}
