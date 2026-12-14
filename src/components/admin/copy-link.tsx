"use client";

import { useState } from "react";

/** The customer's order page link, to send them (e.g. on WhatsApp). Built from the address you're on. */
export function CustomerLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-stone">
        Their order page: status, and prescription upload. Send it privately; anyone with it can upload to this order.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          }}
          className="rounded-full border border-ink/25 px-4 py-2 text-sm font-medium hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-ink"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <a href={path} target="_blank" rel="noopener" className="rounded-full px-4 py-2 text-sm font-medium underline underline-offset-4">
          Open<span className="sr-only"> customer order page (new tab)</span>
        </a>
      </div>
      <p role="status" aria-live="polite" className="sr-only">{copied ? "Link copied" : ""}</p>
    </div>
  );
}
