import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { NavigationProgress } from "@/components/ui/navigation-progress";
import { ALLOW_INDEXING, SITE_NAME, SITE_URL } from "@/lib/site";

import "./globals.css";

// next/font self-hosts these at build time: no runtime request to Google.
// The brand's single typeface (as in the Eyesthetics 2.0 mockups): self-hosted
// by next/font at build time, so no request to Google from the browser.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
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
  themeColor: "#faf5ff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-NG"
      className={`${jakarta.variable} h-full antialiased`}
      // Browser extensions (e.g. Katalon) add attributes to <html> before React
      // loads. This only ignores attribute mismatches on this one element.
      suppressHydrationWarning
    >
      {/* Shop chrome lives in (store)/layout.tsx; the admin area has its own. */}
      <body className="flex min-h-full flex-col">
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
