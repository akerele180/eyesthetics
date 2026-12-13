import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife, cacheTag } from "next/cache";
import { ImageResponse } from "next/og";

import { frameFor, type Category } from "@/lib/catalogue/products";
import { CATALOGUE_TAG, getProduct, getProducts } from "@/lib/catalogue/queries";
import { frameSvg } from "@/lib/frames/drawing";

/**
 * Product image (1200 x 630 PNG) for link previews and structured data, drawn
 * from the frame spec until real product photos exist. Built at build time.
 */

export async function productImageStaticParams(category: Category) {
  return (await getProducts(category)).map((p) => ({ slug: p.slug }));
}

const svgDataUrl = (svg: string) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

export async function productImageResponse(category: Category, slug: string) {
  const png = await renderProductImage(category, slug);
  if (!png) return new Response("Not found", { status: 404 });
  return new Response(new Blob([new Uint8Array(png)], { type: "image/png" }));
}

/** Cached so the handler prerenders at build time (Cache Components). */
async function renderProductImage(category: Category, slug: string): Promise<Uint8Array | null> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("max");
  const product = await getProduct(category, slug);
  if (!product) return null;

  const logo = await readFile(join(process.cwd(), "public/brand/eyesthetics-wordmark.svg"), "utf8");
  const svg = frameSvg(frameFor(product), { idPrefix: "og" });
  const [, , vw, vh] = svg.match(/viewBox="([^"]+)"/)![1].split(" ").map(Number);
  const drawW = 860;
  const drawH = Math.round((drawW * vh) / vw);

  const image = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f2ede6",
          position: "relative",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- satori renders plain img */}
        <img src={svgDataUrl(svg)} width={drawW} height={drawH} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element -- satori renders plain img */}
        <img
          src={svgDataUrl(logo)}
          width={175}
          height={60}
          alt=""
          style={{ position: "absolute", top: 40, left: 48 }}
        />
      </div>
    ),
    { width: 1200, height: 630 },
  );
  return new Uint8Array(await image.arrayBuffer());
}
