"use client";

import { useEffect, useRef } from "react";

import { EYES, PUPIL_R, PUPIL_REACH } from "./eye-geometry";

/**
 * The header logo's pupils (TODO item 1). Drawn inside the mark's <svg>.
 *
 * - Mouse or trackpad: both pupils look towards the pointer (each from its own
 *   lens, so they converge a little when it's close), and settle back when the
 *   pointer leaves the page.
 * - Touch screens: an occasional glance in a random direction, then back.
 * - Reduced motion, or a hidden tab: they stay at rest, as in the kit.
 * Moves via CSS transform on the circles (SVG user units), so React never
 * re-renders on pointer moves. Server HTML is the rest position.
 */
export function LivelyPupils() {
  const refs = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const svg = refs.current[0]?.ownerSVGElement;
    if (!svg) return;

    // Each pupil at `angle`, `amount` (0-1) of the way to the rim. null = rest.
    const look = (targets: ({ angle: number; amount: number } | null)[]) => {
      targets.forEach((t, i) => {
        const el = refs.current[i];
        if (!el) return;
        const { lens, rest } = EYES[i];
        const x = t ? lens[0] + Math.cos(t.angle) * PUPIL_REACH * t.amount : rest[0];
        const y = t ? lens[1] + Math.sin(t.angle) * PUPIL_REACH * t.amount : rest[1];
        el.style.transform = `translate(${x - rest[0]}px, ${y - rest[1]}px)`;
      });
    };
    const rest = () => look([null, null]);

    let cleanup = () => {};
    const start = () => {
      cleanup();
      rest();
      if (motion.matches) return (cleanup = () => {});

      if (finePointer.matches) {
        let frame = 0;
        let px = 0;
        let py = 0;
        const update = () => {
          frame = 0;
          const box = svg.getBoundingClientRect();
          const scale = box.width / 6144;
          look(
            EYES.map(({ lens }) => {
              const dx = px - (box.left + lens[0] * scale);
              const dy = py - (box.top + lens[1] * scale);
              // Full reach once the pointer is ~3 logo-heights away.
              return { angle: Math.atan2(dy, dx), amount: Math.min(1, Math.hypot(dx, dy) / (box.height * 3)) };
            }),
          );
        };
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
          px = e.clientX;
          py = e.clientY;
          if (!frame) frame = requestAnimationFrame(update);
        };
        const onLeave = (e: PointerEvent) => {
          if (!e.relatedTarget) rest();
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        cleanup = () => {
          cancelAnimationFrame(frame);
          window.removeEventListener("pointermove", onMove);
          document.documentElement.removeEventListener("pointerleave", onLeave);
        };
        return;
      }

      // Touch: glance somewhere every 4-8 s, hold briefly, look back.
      let timer: ReturnType<typeof setTimeout>;
      const glance = () => {
        if (document.visibilityState === "visible") {
          const angle = Math.random() * Math.PI * 2;
          const amount = 0.6 + Math.random() * 0.4;
          look([{ angle, amount }, { angle, amount }]);
          timer = setTimeout(() => {
            rest();
            timer = setTimeout(glance, 4000 + Math.random() * 4000);
          }, 700 + Math.random() * 600);
        } else timer = setTimeout(glance, 4000);
      };
      timer = setTimeout(glance, 2500);
      cleanup = () => clearTimeout(timer);
    };

    start();
    motion.addEventListener("change", start);
    finePointer.addEventListener("change", start);
    return () => {
      cleanup();
      motion.removeEventListener("change", start);
      finePointer.removeEventListener("change", start);
    };
  }, []);

  return (
    <>
      {EYES.map(({ rest }, i) => (
        <circle
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          cx={rest[0]}
          cy={rest[1]}
          r={PUPIL_R}
          className="transition-transform duration-200 ease-out motion-reduce:transition-none"
        />
      ))}
    </>
  );
}
