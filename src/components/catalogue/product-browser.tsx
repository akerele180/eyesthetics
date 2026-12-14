"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

export type FilterGroup = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
};

export type BrowserItem = {
  slug: string;
  /** Filter values per group key; an item matches a group if any value is selected. */
  facets: Record<string, string[]>;
  card: ReactNode;
};

type Props = { groups: FilterGroup[]; items: BrowserItem[] };

/**
 * Listing with filter chips. Filtering is in the browser over a fully
 * prerendered page, so the page stays static. Each chip is a toggle button
 * (aria-pressed), and the result count is announced.
 */
export function ProductBrowser({ groups, items }: Props) {
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  // Links like /eyeglasses?shape=round (mega menu, "Find your shape") open pre-filtered.
  // Read after hydration so the page itself stays static.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial: Record<string, string[]> = {};
    for (const g of groups) {
      const v = params.get(g.key);
      if (v && g.options.some((o) => o.value === v)) initial[g.key] = [v];
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL after hydration
    if (Object.keys(initial).length) setSelected(initial);
  }, [groups]);

  // Phones: filters collapse behind a button so the frames show on the first screen.
  const [filtersOpen, setFiltersOpen] = useState(false);

  const toggle = (key: string, value: string) =>
    setSelected((s) => {
      const cur = s[key] ?? [];
      return { ...s, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
    });

  const visible = useMemo(
    () =>
      items.filter((item) =>
        Object.entries(selected).every(
          ([key, values]) => values.length === 0 || values.some((v) => item.facets[key]?.includes(v)),
        ),
      ),
    [items, selected],
  );

  const activeCount = Object.values(selected).reduce((n, v) => n + v.length, 0);
  const active = activeCount > 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-y border-line py-4">
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="filter-groups"
          onClick={() => setFiltersOpen((v) => !v)}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-ink/25 px-5 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:hidden"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M7 12h10M10 17h4" />
          </svg>
          Filters{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
        <div id="filter-groups" className={`flex-col gap-4 ${filtersOpen ? "flex" : "hidden"} lg:flex`}>
        {groups.map((g) => (
          <div key={g.key} role="group" aria-label={g.label} className="flex flex-wrap items-center gap-2">
            <span className="w-20 shrink-0 text-sm font-medium text-stone" aria-hidden="true">
              {g.label}
            </span>
            {g.options.map((o) => {
              const on = selected[g.key]?.includes(o.value) ?? false;
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(g.key, o.value)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    on ? "border-ink bg-ink text-surface" : "border-ink/20 hover:border-ink/50"
                  }`}
                >
                  {on && (
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {o.label}
                </button>
              );
            })}
          </div>
        ))}
        </div>
        <div className="flex items-center justify-between gap-4">
          <p role="status" aria-live="polite" className="text-sm text-stone">
            {visible.length} {visible.length === 1 ? "frame" : "frames"}
          </p>
          {active && (
            <button
              type="button"
              onClick={() => setSelected({})}
              className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {visible.length > 0 ? (
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.slug} hidden={!visible.includes(item)}>
              {item.card}
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-16 text-center text-stone">
          No frames match those filters yet.{" "}
          <button
            type="button"
            onClick={() => setSelected({})}
            className="font-medium text-ink underline underline-offset-4"
          >
            Clear filters
          </button>
        </p>
      )}
    </div>
  );
}
