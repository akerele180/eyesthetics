/**
 * Button styles as class strings, so links and buttons share one look.
 * shadcn/ui components will be added when a step needs them (dialogs,
 * sheets, selects); these cover plain actions with no extra dependencies.
 */

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60";

const variants = {
  /** Red-orange pill: one main action per view. */
  primary: "bg-accent-strong text-surface hover:bg-accent-hover focus-visible:outline-ink",
  /** Outlined navy pill. */
  secondary:
    "border border-ink/25 bg-surface text-ink hover:bg-ink/5 focus-visible:outline-ink",
  /** Light pill for dark (navy) panels. */
  inverse: "bg-surface text-ink hover:bg-surface/90 focus-visible:outline-surface",
} as const;

const sizes = {
  md: "min-h-11 px-5",
  lg: "min-h-12 px-7",
} as const;

export type ButtonVariant = keyof typeof variants;

export function buttonClass(
  variant: ButtonVariant = "primary",
  size: keyof typeof sizes = "lg",
  extra = "",
) {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}
