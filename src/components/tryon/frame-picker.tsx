"use client";

import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

type Props = {
  frames: FrameSpec[];
  selectedId: string;
  onSelect: (frame: FrameSpec) => void;
};

/**
 * Colour picker for the try-on: a native radio group, so arrow keys, screen
 * readers and forms work by default. The selected option has a ring and a
 * thicker border, and every option shows its colour name (not colour alone).
 */
export function FramePicker({ frames, selectedId, onSelect }: Props) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-center font-medium">Colour</legend>
      <div className="flex flex-wrap justify-center gap-2">
        {frames.map((f) => (
          <label
            key={f.id}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface py-1.5 pr-4 pl-2 transition-colors hover:border-ink/40 has-[:checked]:border-2 has-[:checked]:border-ink has-[:checked]:py-[5px] has-[:checked]:pr-[15px] has-[:checked]:pl-[7px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
          >
            <input
              type="radio"
              name="tryon-colour"
              value={f.id}
              checked={f.id === selectedId}
              onChange={() => onSelect(f)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className="size-6 shrink-0 rounded-full border border-ink/20"
              style={{ backgroundColor: f.swatch }}
            />
            <span className="text-sm font-medium">{f.colourName}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
