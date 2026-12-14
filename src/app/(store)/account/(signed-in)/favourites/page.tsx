import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { AccountTitle, Empty } from "@/components/account/ui";
import { ProductCard } from "@/components/catalogue/product-card";
import { buttonClass } from "@/components/ui/button";
import { listFavouriteKeys } from "@/lib/account/favourites";
import { requireCustomer } from "@/lib/account/session";
import { getProducts } from "@/lib/catalogue/queries";
import type { Product } from "@/lib/catalogue/products";
import { AccountSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Favourites" };

export default function FavouritesPage() {
  return (
    <Suspense fallback={<AccountSkeleton label="Loading your favourites" />}>
      <Favourites />
    </Suspense>
  );
}

const TONES = ["lilac", "peach", "sky", "sand"] as const;

async function Favourites() {
  const { user } = await requireCustomer("/account/favourites");
  const [keys, all] = await Promise.all([listFavouriteKeys(user.id), getProducts()]);
  const products = keys
    .map((k) => all.find((p) => `${p.category}/${p.slug}` === k))
    .filter((p): p is Product => Boolean(p));
  return (
    <div className="flex flex-col gap-8">
      <AccountTitle sub="Tap the heart on any frame to save it here. They follow you to every device you sign in on.">Favourites</AccountTitle>
      {products.length === 0 ? (
        <Empty title="Nothing saved yet" action={<Link href="/eyeglasses" className={buttonClass("primary")}>Browse frames</Link>}>
          Save frames you like with the heart, then compare them here or try them on.
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p, i) => (
            <li key={`${p.category}/${p.slug}`}>
              <ProductCard product={p} tone={TONES[i % TONES.length]} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
