import Link from "@/components/ui/link";

import { IconUser } from "@/components/ui/icons";

/** Header account button. Goes to the account, or to sign-in for guests (Proxy redirects). */
export function AccountLink({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/account"
      className={`inline-flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 ${
        light ? "hover:bg-surface/15 focus-visible:outline-surface" : "hover:bg-panel focus-visible:outline-ink"
      }`}
    >
      <span className="sr-only">Your account</span>
      <IconUser size={22} />
    </Link>
  );
}
