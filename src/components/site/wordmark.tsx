/**
 * The EYESTHETICS wordmark: uppercase editorial serif, widely spaced
 * (BRAND_GUIDE.md). Live text, so it's sharp at any size and needs no image.
 * The tone follows the text colour of where it's placed.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-serif font-medium tracking-[0.16em] uppercase ${className}`}>
      Eyesthetics
    </span>
  );
}

/**
 * The "E" monogram: an E inside a lens ring. For tight spaces and the favicon
 * (src/app/icon.svg mirrors it).
 */
export function Monogram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M11.5 9h9v1.6h-7.2v4.6h6.2v1.6h-6.2v4.6h7.4V23h-9.2z" fill="currentColor" />
    </svg>
  );
}
