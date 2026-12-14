type Item = { q: string; a: string };

/** Native disclosure FAQ plus FAQPage structured data. */
export function Faq({ items, id = "faq" }: { items: Item[]; id?: string }) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
  return (
    <section aria-labelledby={`${id}-heading`} className="flex flex-col gap-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }}
      />
      <h2 id={`${id}-heading`} className="font-display text-3xl tracking-tight sm:text-4xl">
        Questions people ask
      </h2>
      <div className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <details key={i.q} className="group py-2">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-lg font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
              {i.q}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 transition-transform group-open:rotate-45" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </summary>
            <p className="max-w-prose pb-4 text-stone">{i.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
