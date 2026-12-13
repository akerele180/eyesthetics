import { productImageResponse, productImageStaticParams } from "../../../_catalogue/product-image";

export function generateStaticParams() {
  return productImageStaticParams("sunglasses");
}

export async function GET(_req: Request, { params }: RouteContext<"/sunglasses/[slug]/image.png">) {
  return productImageResponse("sunglasses", (await params).slug);
}
