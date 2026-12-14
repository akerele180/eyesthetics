import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

type Props = { frame: FrameSpec; idPrefix: string; className?: string };

const CYCLE = "8s";

/**
 * Lenses that darken and clear on a loop, with an Indoors / Outdoors label
 * and a sun that fades in. Pure CSS (registered custom properties), no JS.
 * With reduced motion the loop doesn't run and the lens stays clear; the
 * caption still explains the change.
 */
export function PhotochromicDemo({ frame, idPrefix, className }: Props) {
  const anim = (name: string) => ({ animation: `${name} ${CYCLE} ease-in-out infinite` });
  return (
    <figure className={`relative flex flex-col items-center gap-4 ${className ?? ""}`}>
      <div aria-hidden="true" className="relative w-full">
        <svg
          viewBox="0 0 48 48"
          className="absolute -top-6 right-2 size-14 text-accent sm:-top-10 sm:size-20"
          style={anim("photochromic-sun")}
        >
          <circle cx="24" cy="24" r="9" fill="currentColor" />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x="22.5" y="2" width="3" height="8" rx="1.5" fill="currentColor" transform={`rotate(${i * 45} 24 24)`} />
          ))}
        </svg>
        <div style={anim("photochromic")}>
          <FrameDrawing frame={frame} idPrefix={idPrefix} lensVars className="w-full" />
        </div>
      </div>
      <figcaption className="relative flex h-8 items-center justify-center text-sm font-medium">
        <span className="rounded-full bg-surface px-3 py-1 text-ink shadow-sm">
          <span className="sr-only">Photochromic lenses: </span>
          <span className="motion-safe:hidden">Clear indoors, dark in the sun</span>
          <span className="motion-reduce:hidden">
            <span className="inline-grid">
              <span className="col-start-1 row-start-1" style={anim("photochromic-indoors")}>
                Indoors: clear
              </span>
              <span className="col-start-1 row-start-1" style={anim("photochromic-outdoors")}>
                Outdoors: dark
              </span>
            </span>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
