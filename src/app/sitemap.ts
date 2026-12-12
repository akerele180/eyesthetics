import type { MetadataRoute } from "next";

import { CATEGORIES, productPath } from "@/lib/catalogue/products";
import { getProducts } from "@/lib/catalogue/queries";
import { absoluteUrl } from "@/lib/site";

const LENS_PAGES = ["/lenses", "/lenses/photochromic", "/lenses/blue-light", "/lenses/computer-glasses"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...CATEGORIES.map((c) => ({
      url: absoluteUrl(`/${c}`),
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...products.map((p) => ({
      url: absoluteUrl(productPath(p)),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: [absoluteUrl(`${productPath(p)}/image.png`)],
    })),
    ...LENS_PAGES.map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
