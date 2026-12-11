import type { Metadata, Viewport } from "next";
import { Fraunces, Hanken_Grotesk } from "next/font/google";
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
  title: {
    default: "Eyesthetics",
    template: "%s · Eyesthetics",
  },
  description: "Eyewear you can try on live, right in your browser.",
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
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
