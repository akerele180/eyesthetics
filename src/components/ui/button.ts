/**
 * Button styles as class strings, so links and buttons share one look.
 * Pills throughout, as in the brand mockups. shadcn/ui components can be added
 * when a step needs them (dialogs, sheets, selects).
 */

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,border-color,color,transform,box-shadow] duration-200 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60";

const variants = {
  /** Brand purple: one main action per view. */
  primary:
    "bg-brand text-surface shadow-[0_6px_20px_-8px_rgb(111_85_132/0.7)] hover:bg-brand-hover hover:shadow-[0_10px_28px_-10px_rgb(111_85_132/0.8)] focus-visible:outline-ink",
  /** Outlined ink pill. */
  secondary: "border border-ink/20 bg-surface text-ink hover:border-ink/50 hover:bg-panel focus-visible:outline-ink",
  /** Solid light pill for dark or purple sections. */
  inverse: "bg-surface text-ink hover:bg-panel focus-visible:outline-surface",
  /** Outlined light pill for dark or purple sections. */
  "outline-inverse": "border border-surface/70 text-surface hover:bg-surface/10 focus-visible:outline-surface",
} as const;

const sizes = {
  md: "min-h-11 px-5 text-sm",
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
