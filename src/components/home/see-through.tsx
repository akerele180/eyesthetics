"use client";

import Link from "@/components/ui/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button";
import { lensOutline } from "@/lib/frames/geometry";

/**
 * "See through our lenses": an illustrated midday Lagos lagoon, with a
 * lens-shaped window showing the same scene through a chosen tint. Drag the
 * lens, tap anywhere to send it there, or focus it and use the arrow keys.
 *
 * Honest by design: clear lenses change nothing about the sun's brightness
 * (only tints do), and nothing here suggests polarisation, which isn't sold.
 */

type Tint = {
  id: string;
  name: string;
  body: string;
  cta: { href: string; label: string };
  /** feColorMatrix values (4x5) applied to the scene inside the lens. */
  matrix: string;
  /** Whether the midday glare overlay is softened inside the lens. */
  calmsGlare: boolean;
};

const TINTS: Tint[] = [
  {
    id: "clear",
    name: "Clear",
    body: "Our standard lenses: anti-reflective, scratch-resistant and UV-blocking. The world looks exactly as it is, sun and all.",
    cta: { href: "/eyeglasses", label: "Shop eyeglasses" },
    matrix: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0",
    calmsGlare: false,
  },
  {
    id: "photochromic",
    name: "Photochromic",
    body: "Darkens in sunlight and clears again indoors. Shown here as it looks outdoors at midday.",
    cta: { href: "/lenses/photochromic", label: "About photochromic" },
    matrix: "0.5 0.04 0.02 0 0.01  0.03 0.48 0.03 0 0.01  0.02 0.03 0.44 0 0.01  0 0 0 1 0",
    calmsGlare: true,
  },
  {
    id: "blue-light",
    name: "Blue-light filtering",
    body: "A soft, warm cast on screens and LED light. A comfort choice, not a medical one.",
    cta: { href: "/lenses/blue-light", label: "About blue-light" },
    matrix: "1.04 0.02 0 0 0.02  0.01 1 0 0 0.01  0 0.04 0.8 0 0  0 0 0 1 0",
    calmsGlare: false,
  },
  {
    id: "sun",
    name: "Sun tint",
    body: "Tinted sunglass lenses that block UV and take the edge off a bright day.",
    cta: { href: "/sunglasses", label: "Shop sunglasses" },
    matrix: "0.3 0.12 0.04 0 0  0.08 0.42 0.06 0 0  0.04 0.12 0.26 0 0  0 0 0 1 0",
    calmsGlare: true,
  },
];

const VB = { w: 1600, h: 800 };
const LENS = { w: 440, h: 330 };

function lensPath() {
  const pts = lensOutline("rectangle", LENS.w, LENS.h);
  return `M${pts.map((p) => `${p.x.toFixed(1)} ${(-p.y).toFixed(1)}`).join("L")}Z`;
}

export function SeeThrough() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [tintId, setTintId] = useState("photochromic");
  const [pos, setPosState] = useState({ x: 620, y: 420 });
  // Mirror of `pos` for the glide, which must read the current position synchronously.
  const posRef = useRef(pos);
  const setPos = useCallback((next: { x: number; y: number } | ((p: { x: number; y: number }) => { x: number; y: number })) => {
    const value = typeof next === "function" ? next(posRef.current) : next;
    posRef.current = value;
    setPosState(value);
  }, []);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const tween = useRef<number | null>(null);
  const interacted = useRef(false);
  const d = useMemo(() => lensPath(), []);
  const tint = TINTS.find((t) => t.id === tintId)!;

  const clamp = (p: { x: number; y: number }) => ({
    x: Math.min(VB.w - LENS.w / 2 + 40, Math.max(LENS.w / 2 - 40, p.x)),
    y: Math.min(VB.h - LENS.h / 2 + 20, Math.max(LENS.h / 2 - 20, p.y)),
  });

  /** Ease the lens to a point (instant with reduced motion). Start values live in the closure, not in a state updater. */
  const glideTo = useCallback(
    (target: { x: number; y: number }, ms = 520) => {
      if (tween.current) cancelAnimationFrame(tween.current);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setPos(target);
      const from = posRef.current;
      let t0: number | null = null;
      const step = (t: number) => {
        t0 ??= t;
        const k = Math.min(1, (t - t0) / ms);
        const e = 1 - Math.pow(1 - k, 3);
        setPos({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e });
        tween.current = k < 1 ? requestAnimationFrame(step) : null;
      };
      tween.current = requestAnimationFrame(step);
    },
    [setPos],
  );

  // A gentle hint that the lens moves, until someone touches it.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      if (!interacted.current) glideTo({ x: 860, y: 400 }, 1600);
    }, 900);
    return () => clearTimeout(timer);
  }, [glideTo]);

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 120 : 40;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    interacted.current = true;
    setPos((p) => clamp({ x: p.x + m[0], y: p.y + m[1] }));
  };

  const id = (n: string) => `${uid}-${n}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-stretch">
      <figure className="relative overflow-hidden rounded-[2rem] bg-ink shadow-[0_40px_80px_-40px_rgb(45_27_78/0.6)]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB.w} ${VB.h}`}
          className="block h-auto w-full select-none"
          role="group"
          aria-labelledby={id("title")}
          onPointerDown={(e) => {
            if ((e.target as Element).closest("[data-lens]")) return;
            interacted.current = true;
            glideTo(clamp(toSvg(e)));
          }}
        >
          {/* One string: React hydrates <title> text as a single node. */}
          <title id={id("title")}>{`Illustration of a Lagos lagoon at midday, seen through a ${tint.name.toLowerCase()} lens`}</title>
          <defs>
            <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3f7fd0" />
              <stop offset="0.55" stopColor="#8fc1ee" />
              <stop offset="1" stopColor="#f7e6c6" />
            </linearGradient>
            <linearGradient id={id("water")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3f8cc4" />
              <stop offset="1" stopColor="#174d78" />
            </linearGradient>
            <radialGradient id={id("sun")} cx="0.79" cy="0.17" r="0.55">
              <stop offset="0" stopColor="#fffdf3" stopOpacity="1" />
              <stop offset="0.12" stopColor="#fff6d6" stopOpacity="0.85" />
              <stop offset="0.45" stopColor="#fff2cc" stopOpacity="0.18" />
              <stop offset="1" stopColor="#fff2cc" stopOpacity="0" />
            </radialGradient>
            <filter id={id("tint")} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={tint.matrix} />
            </filter>
            <clipPath id={id("clip")}>
              <path d={d} transform={`translate(${pos.x} ${pos.y})`} />
            </clipPath>
            <g id={id("scene")}>
              <rect width={VB.w} height="600" fill={`url(#${id("sky")})`} />
              <circle cx="1265" cy="135" r="62" fill="#fffbe9" />
              {[[180, 110, 120], [420, 70, 90], [930, 150, 140], [1480, 90, 80]].map(([cx, cy, rx], i) => (
                <g key={i} fill="#fff" opacity="0.85">
                  <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.28} />
                  <ellipse cx={cx + rx * 0.35} cy={cy - rx * 0.16} rx={rx * 0.5} ry={rx * 0.26} />
                </g>
              ))}
              {/* Far skyline */}
              <g fill="#8ea3bd">
                {[60, 140, 190, 260, 300, 380, 470, 520, 610, 700, 760, 850, 930, 1010, 1080, 1150, 1240, 1320, 1400, 1470, 1540].map((x, i) => {
                  const h = 70 + ((i * 53) % 130);
                  return <rect key={x} x={x} y={560 - h} width={46 + (i % 3) * 14} height={h} rx="3" />;
                })}
                <rect x="1058" y="300" width="56" height="260" rx="4" />
                <rect x="1083" y="262" width="6" height="40" />
              </g>
              {/* Near skyline with windows */}
              <g>
                {[0, 110, 250, 330, 470, 560, 690, 800, 900, 1020, 1160, 1250, 1380, 1470].map((x, i) => {
                  const h = 60 + ((i * 37) % 90);
                  const w = 80 + (i % 4) * 18;
                  return (
                    <g key={x}>
                      <rect x={x} y={575 - h} width={w} height={h} fill="#5f7590" />
                      {Array.from({ length: Math.floor(h / 22) }, (_, r) =>
                        Array.from({ length: Math.floor(w / 22) }, (_, c) => (
                          <rect key={`${r}-${c}`} x={x + 8 + c * 22} y={575 - h + 10 + r * 22} width="9" height="9" fill="#c9daea" opacity={(r + c + i) % 3 ? 0.55 : 0.2} />
                        )),
                      )}
                    </g>
                  );
                })}
              </g>
              {/* Bridge */}
              <rect x="0" y="566" width={VB.w} height="12" fill="#d9dee4" />
              <g fill="#b7c0ca">
                {Array.from({ length: 21 }, (_, i) => (
                  <rect key={i} x={i * 80 + 10} y="578" width="10" height="40" />
                ))}
              </g>
              {/* Water */}
              <rect x="0" y="600" width={VB.w} height="200" fill={`url(#${id("water")})`} />
              <g fill="#9fd0f2" opacity="0.5">
                {Array.from({ length: 28 }, (_, i) => (
                  <rect key={i} x={(i * 173) % 1560} y={625 + ((i * 47) % 160)} width={40 + (i % 5) * 18} height="3" rx="1.5" />
                ))}
              </g>
              {/* Sun's reflection on the water */}
              <g fill="#fff8de" opacity="0.8">
                {Array.from({ length: 14 }, (_, i) => (
                  <rect key={i} x={1265 - 60 + ((i * 37) % 120)} y={612 + i * 13} width={30 + ((i * 11) % 50)} height="4" rx="2" />
                ))}
              </g>
              {/* Boats */}
              <g>
                <path d="M300 690h120l-18 20h-86z" fill="#f2f2f2" />
                <rect x="340" y="662" width="26" height="28" fill="#e8553f" />
                <path d="M980 720h90l-14 15h-64z" fill="#f2f2f2" />
                <rect x="1008" y="700" width="18" height="20" fill="#2f5d8a" />
              </g>
              {/* Palms */}
              {[
                { x: 70, s: 1 },
                { x: 1530, s: -1 },
              ].map(({ x, s }) => (
                <g key={x} transform={`translate(${x} 800) scale(${s} 1)`}>
                  <path d="M0 0c10-120 0-250 50-360" stroke="#5a3d2b" strokeWidth="22" fill="none" strokeLinecap="round" />
                  <g fill="#2f6b3a">
                    <path d="M50-360c60-40 140-40 190 10-70-10-130 0-190-10z" />
                    <path d="M50-360c-50-50-130-60-190-20 70 0 130 10 190 20z" />
                    <path d="M50-360c40 10 110 60 130 130-50-60-100-90-130-130z" />
                    <path d="M50-360c-30 30-80 90-80 160 20-70 50-120 80-160z" />
                    <path d="M50-360c20-60 70-100 140-110-50 30-100 70-140 110z" />
                  </g>
                </g>
              ))}
            </g>
          </defs>

          {/* Naked eye: the scene plus strong midday glare. */}
          <use href={`#${id("scene")}`} />
          <rect width={VB.w} height={VB.h} fill={`url(#${id("sun")})`} />

          {/* Through the lens. */}
          <g clipPath={`url(#${id("clip")})`}>
            <use href={`#${id("scene")}`} filter={`url(#${id("tint")})`} />
            <rect width={VB.w} height={VB.h} fill={`url(#${id("sun")})`} opacity={tint.calmsGlare ? 0.25 : 1} filter={`url(#${id("tint")})`} />
          </g>

          {/* The lens itself: drag handle, keyboard focusable. */}
          <g
            data-lens
            tabIndex={0}
            role="button"
            aria-label={`Lens window. Drag it, or use the arrow keys to move it (Shift for bigger steps).`}
            onKeyDown={onKey}
            onPointerDown={(e) => {
              interacted.current = true;
              if (tween.current) cancelAnimationFrame(tween.current);
              (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              setPos(clamp(toSvg(e)));
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            transform={`translate(${pos.x} ${pos.y})`}
            className={`outline-none ${dragging ? "cursor-grabbing" : "cursor-grab"} [&:focus-visible>.ring]:opacity-100`}
            style={{ touchAction: "none" }}
          >
            <path d={d} fill="transparent" />
            <path d={d} fill="none" stroke="#2d1b4e" strokeWidth="22" strokeLinejoin="round" />
            <path d={d} fill="none" stroke="#6f5584" strokeWidth="10" strokeLinejoin="round" />
            <path className="ring opacity-0 transition-opacity" d={d} fill="none" stroke="#ec4899" strokeWidth="6" transform="scale(1.09)" />
            <path d={`M${-LENS.w * 0.32} ${-LENS.h * 0.28}q${LENS.w * 0.12} -${LENS.h * 0.1} ${LENS.w * 0.3} -${LENS.h * 0.08}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="8" strokeLinecap="round" fill="none" />
          </g>
        </svg>
        <figcaption className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full bg-ink/70 px-3 py-1.5 text-xs font-semibold text-surface backdrop-blur">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          Drag the lens
        </figcaption>
      </figure>

      <div className="flex flex-col gap-5 rounded-[2rem] bg-ink p-6 text-surface sm:p-8">
        <fieldset>
          <legend className="text-xs font-semibold tracking-[0.14em] text-surface/70 uppercase">Choose a lens</legend>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {TINTS.map((t) => (
              <label
                key={t.id}
                className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 text-center text-sm font-semibold ring-1 ring-surface/20 transition-colors hover:bg-surface/10 has-[:checked]:bg-surface has-[:checked]:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
              >
                <input type="radio" name={id("tint")} value={t.id} checked={t.id === tintId} onChange={() => setTintId(t.id)} className="sr-only" />
                {t.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite" className="flex flex-1 flex-col gap-3">
          <p className="font-display text-2xl">{tint.name}</p>
          <p className="text-surface/80">{tint.body}</p>
        </div>
        <Link href={tint.cta.href} className={buttonClass("inverse", "lg", "w-full")}>
          {tint.cta.label}
        </Link>
      </div>
    </div>
  );
}
