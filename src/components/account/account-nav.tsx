"use client";

import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";

import { IconBag, IconDocument, IconHeart, IconMapPin, IconSettings, IconUser } from "@/components/ui/icons";

const LINKS = [
  { href: "/account", label: "Overview", icon: IconUser },
  { href: "/account/orders", label: "Orders", icon: IconBag },
  { href: "/account/favourites", label: "Favourites", icon: IconHeart },
  { href: "/account/addresses", label: "Addresses", icon: IconMapPin },
  { href: "/account/prescriptions", label: "Prescriptions", icon: IconDocument },
  { href: "/account/settings", label: "Settings", icon: IconSettings },
];

/** Account sections: a 3 × 2 grid of tiles on phones (all visible, current one obvious), a side list on desktop. */
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account">
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:flex lg:flex-col lg:gap-1">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const current = href === "/account" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-line px-1 py-2 text-center text-xs font-semibold transition-colors hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-surface lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:border-transparent lg:px-4 lg:py-0 lg:text-left lg:text-base"
              >
                <Icon size={20} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
