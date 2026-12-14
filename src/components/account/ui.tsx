import type { ReactNode } from "react";

export function AccountTitle({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{children}</h1>
        {sub && <p className="max-w-prose text-stone">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[2rem] border border-dashed border-ink/20 p-8">
      <p className="font-display text-2xl">{title}</p>
      <p className="max-w-prose text-stone">{children}</p>
      {action}
    </div>
  );
}

export const dateShort = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });

export function AccountLoading() {
  return <p className="text-stone">Loading…</p>;
}
