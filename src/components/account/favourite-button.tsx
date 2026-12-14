"use client";

import { IconHeart } from "@/components/ui/icons";

import { favouriteKey, toggleFavourite, useFavourites } from "./account-store";

/**
 * Heart toggle. Works for guests (saved on this device) and follows the
 * account when signed in. A real toggle button: aria-pressed plus a name that
 * says which frame, and the filled heart is shape, not just colour.
 */
export function FavouriteButton({
  category,
  slug,
  name,
  className = "",
  size = "md",
}: {
  category: string;
  slug: string;
  name: string;
  className?: string;
  size?: "md" | "lg";
}) {
  const key = favouriteKey(category, slug);
  const on = useFavourites().includes(key);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => void toggleFavourite(key)}
      title={on ? "Saved to favourites" : "Save to favourites"}
      className={`inline-flex items-center justify-center rounded-full bg-surface/90 text-ink shadow-sm ring-1 ring-ink/10 backdrop-blur transition-[transform,color] duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-95 ${
        size === "lg" ? "size-12" : "size-10"
      } ${on ? "text-accent-strong" : ""} ${className}`}
    >
      <span className="sr-only">Save {name} to favourites</span>
      <IconHeart size={size === "lg" ? 24 : 20} filled={on} />
    </button>
  );
}
