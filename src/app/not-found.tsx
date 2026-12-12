import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-4 py-24">
      <p className="text-sm font-medium tracking-wide text-stone uppercase">Page not found</p>
      <h1 className="font-serif text-5xl leading-tight tracking-tight text-balance sm:text-6xl">
        We couldn&apos;t find that page.
      </h1>
      <p className="max-w-prose text-lg text-stone">
        The frame may have been renamed or retired, or the link may have a typo. Our full range
        is a tap away.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/eyeglasses" className={buttonClass("primary")}>
          Shop eyeglasses
        </Link>
        <Link href="/sunglasses" className={buttonClass("secondary", "lg")}>
          Shop sunglasses
        </Link>
      </div>
    </div>
  );
}
