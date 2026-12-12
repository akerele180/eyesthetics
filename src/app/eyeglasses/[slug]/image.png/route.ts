import { productImageResponse, productImageStaticParams } from "../../../_catalogue/product-image";

export function generateStaticParams() {
  return productImageStaticParams("eyeglasses");
}

export async function GET(_req: Request, { params }: RouteContext<"/eyeglasses/[slug]/image.png">) {
  return productImageResponse("eyeglasses", (await params).slug);
}
