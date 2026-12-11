import { frameSvg } from "@/lib/frames/drawing";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

type Props = {
  frame: FrameSpec;
  /** Unique per drawing on the page (keeps SVG gradient ids apart). */
  idPrefix: string;
  /** Accessible name; leave out when nearby text already names the frame. */
  title?: string;
  className?: string;
  /** Lens tint follows --lens-tint / --lens-o (previews, photochromic demo). */
  lensVars?: boolean;
};

/** Server-rendered front view of a frame. Our own data, so the markup is trusted. */
export function FrameDrawing({ frame, idPrefix, title, className, lensVars }: Props) {
  return (
    <div
      className={`[&>svg]:h-auto [&>svg]:w-full ${className ?? ""}`}
      dangerouslySetInnerHTML={{ __html: frameSvg(frame, { idPrefix, title, lensVars }) }}
    />
  );
}
