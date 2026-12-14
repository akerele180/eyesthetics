import type { Metadata } from "next";
import { Suspense } from "react";

import { AddressBook } from "@/components/account/address-book";
import { AccountTitle } from "@/components/account/ui";
import { listAddresses } from "@/lib/account/addresses";
import { requireCustomer } from "@/lib/account/session";
import { AccountSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Addresses" };

export default function AddressesPage() {
  return (
    <Suspense fallback={<AccountSkeleton label="Loading your addresses" />}>
      <Addresses />
    </Suspense>
  );
}

async function Addresses() {
  const { user } = await requireCustomer("/account/addresses");
  const rows = await listAddresses(user.id);
  return (
    <div className="flex flex-col gap-8">
      <AccountTitle sub="Pick one at checkout instead of typing it again. Your default comes first.">Addresses</AccountTitle>
      <AddressBook
        addresses={rows.map(({ id, fullName, phone, line1, line2, city, state, isDefault }) => ({ id, fullName, phone, line1, line2, city, state, isDefault }))}
      />
    </div>
  );
}
