import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <h1 className="font-serif text-5xl leading-tight tracking-tight">
        Eyesthetics
      </h1>
      <p className="max-w-prose text-lg text-stone">
        Storefront coming soon. The try-on prototype is ready to test.
      </p>
      <div>
        <Link
          href="/tryon"
          className="inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-medium text-surface transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Open try-on prototype
        </Link>
      </div>
    </main>
  );
}
