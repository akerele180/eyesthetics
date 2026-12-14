"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { IconArrowLeft, IconArrowRight } from "./icons";

/**
 * Horizontal card rail with snap scrolling. Works with touch, trackpad, Shift+
 * wheel and the keyboard (tab moves into cards; the rail scrolls them into
 * view). Arrow buttons and a progress bar mirror the scroll position.
 */
export function Rail({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [state, setState] = useState({ progress: 0, atStart: true, atEnd: false, overflow: false });

  const sync = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setState({
      progress: max > 0 ? el.scrollLeft / max : 0,
      atStart: el.scrollLeft <= 4,
      atEnd: el.scrollLeft >= max - 4,
      overflow: max > 4,
    });
  }, []);

  useEffect(() => {
    sync();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sync]);

  const by = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const arrow =
    "inline-flex size-11 items-center justify-center rounded-full border border-ink/15 bg-surface transition-[background-color,opacity] hover:bg-panel focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-35";

  return (
    <div className="flex flex-col gap-6">
      <ul
        ref={ref}
        onScroll={sync}
        aria-label={label}
        className="rail -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 sm:gap-5"
      >
        {children}
      </ul>
      {state.overflow && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => by(-1)} disabled={state.atStart} className={arrow}>
            <span className="sr-only">Scroll back</span>
            <IconArrowLeft size={18} />
          </button>
          <button type="button" onClick={() => by(1)} disabled={state.atEnd} className={arrow}>
            <span className="sr-only">Scroll forward</span>
            <IconArrowRight size={18} />
          </button>
          <span aria-hidden="true" className="relative ml-2 h-1 w-40 overflow-hidden rounded-full bg-line">
            <span
              className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-ink transition-transform duration-150"
              style={{ transform: `translateX(${state.progress * 200}%)` }}
            />
          </span>
        </div>
      )}
    </div>
  );
}
