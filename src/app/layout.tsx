import type { Metadata, Viewport } from "next";
import { Fraunces, Hanken_Grotesk } from "next/font/google";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { ALLOW_INDEXING, SITE_NAME, SITE_URL } from "@/lib/site";

import "./globals.css";

// next/font self-hosts these at build time: no runtime request to Google.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: eyewear you can try on live`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    "Shop eyeglasses and sunglasses in Nigeria and try them on live, at true size, in your browser.",
  openGraph: { siteName: SITE_NAME, locale: "en_NG", type: "website" },
  // Off until launch (see src/lib/site.ts), so sample products never get indexed.
  robots: ALLOW_INDEXING ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#faf8f5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-NG"
      className={`${fraunces.variable} ${hanken.variable} h-full antialiased`}
      // Browser extensions (e.g. Katalon) add attributes to <html> before React
      // loads. This only ignores attribute mismatches on this one element.
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
