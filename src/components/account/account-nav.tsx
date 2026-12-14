"use client";

import Link from "next/link";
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

/** Account sections: a scrollable pill row on phones, a side list on desktop. */
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0 rail">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const current = href === "/account" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-full border border-line px-4 text-sm font-semibold whitespace-nowrap transition-colors hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-surface lg:rounded-2xl lg:border-transparent lg:px-4 lg:text-base"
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
