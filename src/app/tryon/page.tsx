import type { Metadata } from "next";
import Link from "next/link";

import { TryOnLauncher } from "@/components/tryon/try-on-launcher";

export const metadata: Metadata = {
  title: "Try on",
  description: "Try frames on live with your camera. Video stays on your device.",
  // Prototype route: keep it out of search results for now.
  robots: { index: false, follow: false },
};

export default function TryOnPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <Link
          href="/"
          className="w-fit text-sm text-stone underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Eyesthetics
        </Link>
        <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Virtual try-on
        </h1>
        <p className="max-w-prose text-stone">
          Prototype with a placeholder frame. Works best in good, even light with your face
          about an arm&apos;s length from the camera.
        </p>
      </header>
      <TryOnLauncher />
    </main>
  );
}
