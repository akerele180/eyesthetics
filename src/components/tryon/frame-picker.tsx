"use client";

import { frameSizeLabel, SHAPE_LABEL, type FrameSpec } from "@/lib/tryon/frames/catalogue";

type Props = {
  frames: FrameSpec[];
  selectedId: string;
  onSelect: (frame: FrameSpec) => void;
};

/**
 * Native radio group, so arrow keys, screen readers and forms work by default.
 * The selected card is marked by a thicker border and a check icon, not by colour alone.
 */
export function FramePicker({ frames, selectedId, onSelect }: Props) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-serif text-xl">Choose a frame</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {frames.map((f) => {
          const checked = f.id === selectedId;
          return (
            <label
              key={f.id}
              className="relative flex cursor-pointer flex-col gap-1 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-ink/40 has-[:checked]:border-2 has-[:checked]:border-ink has-[:checked]:p-[11px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
            >
              <input
                type="radio"
                name="frame"
                value={f.id}
                checked={checked}
                onChange={() => onSelect(f)}
                className="sr-only"
              />
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-full border border-ink/20"
                  style={{ backgroundColor: f.swatch }}
                />
                <span className="font-medium">{f.name}</span>
                {checked && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="ml-auto size-4 text-ink"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className="text-sm text-stone">
                {SHAPE_LABEL[f.shape]} · {frameSizeLabel(f)}
              </span>
              <span className="text-sm text-stone">{f.colourName}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
