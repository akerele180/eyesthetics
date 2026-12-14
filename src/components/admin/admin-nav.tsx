import Link from "@/components/ui/link";

import { signOut } from "@/app/admin/actions";
import { getAdmin } from "@/lib/admin/session";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/team", label: "Team" },
  { href: "/admin/audit", label: "Audit log" },
];

/** Shown only when signed in. */
export async function AdminNav() {
  const admin = await getAdmin();
  if (!admin) return null;
  return (
    <nav aria-label="Admin" className="flex items-center gap-1 overflow-x-auto text-sm">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="rounded-full px-3 py-2 whitespace-nowrap hover:bg-surface/10 focus-visible:outline-2 focus-visible:outline-surface"
        >
          {l.label}
        </Link>
      ))}
      <span className="hidden px-2 text-surface/70 sm:inline">{admin.user.name}</span>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-full border border-surface/40 px-3 py-1.5 whitespace-nowrap hover:bg-surface/10 focus-visible:outline-2 focus-visible:outline-surface"
        >
          Sign out
        </button>
      </form>
    </nav>
  );
}
