/**
 * Site-wide settings.
 *
 * NEXT_PUBLIC_SITE_URL: the public origin, used for canonical URLs, the
 * sitemap and structured data. No domain is chosen yet.
 *
 * ALLOW_INDEXING=true: lets search engines index the site. Off by default so a
 * deploy with sample products never ends up in search results.
 */

export const SITE_NAME = "Eyesthetics";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

export const ALLOW_INDEXING = process.env.ALLOW_INDEXING === "true";

export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;
