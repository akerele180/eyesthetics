"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

import { buttonClass } from "@/components/ui/button";
import { IconArrowLeft, IconArrowRight, IconPause, IconPlay } from "@/components/ui/icons";

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: ReactNode;
  body: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  visual: ReactNode;
};

const DURATION_MS = 7000;

/**
 * Hero carousel on the brand gradient. Auto-advances with visible progress
 * bars; pauses on hover, on keyboard focus inside, and with the pause button;
 * never auto-plays for people who prefer reduced motion (WCAG 2.2.2).
 * APG carousel pattern: region with roledescription, labelled slides, only the
 * current slide is visible to assistive tech.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [progress, setProgress] = useState(0);
  const start = useRef<number | null>(null);
  const regionId = useId();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const go = useCallback(
    (next: number) => {
      setIndex((next + slides.length) % slides.length);
      setProgress(0);
      start.current = null;
    },
    [slides.length],
  );

  const running = playing && !hovered && !focused && !reduced;
  useEffect(() => {
    if (!running) {
      start.current = null;
      return;
    }
    let raf = 0;
    const base = progress;
    const tick = (t: number) => {
      if (start.current === null) start.current = t - base * DURATION_MS;
      const p = (t - start.current) / DURATION_MS;
      if (p >= 1) {
        go(index + 1);
        return;
      }
      setProgress(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- progress is read once as the resume point
  }, [running, index, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      id={regionId}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
      }}
      className="relative -mt-[76px] px-2 pt-2 sm:px-3 sm:pt-3"
    >
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-hero-from via-brand to-hero-to text-surface sm:rounded-[2.5rem]">
        {/* Soft light, behind everything */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 -left-24 size-[34rem] rounded-full bg-surface/10 blur-3xl" />
          <div className="absolute -right-32 -bottom-48 size-[38rem] rounded-full bg-accent/25 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgb(250_245_255/0.14),transparent_45%)]" />
        </div>

        <div className="relative grid min-h-[min(92svh,860px)] grid-cols-1">
          {slides.map((s, i) => {
            const active = i === index;
            return (
              <div
                key={s.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${slides.length}`}
                aria-hidden={!active}
                inert={!active}
                className={`col-start-1 row-start-1 mx-auto grid w-full max-w-7xl items-center gap-6 px-6 pt-32 pb-36 transition-opacity duration-700 sm:px-10 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-28 lg:pb-28 max-sm:pt-24 max-sm:pb-28 ${
                  active ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
              >
                <div className={`flex flex-col gap-5 transition-transform duration-700 ${active ? "translate-y-0" : "translate-y-4"}`}>
                  <p className="inline-flex w-fit items-center gap-2 rounded-full bg-surface/12 px-3 py-1 text-xs font-semibold tracking-[0.14em] uppercase ring-1 ring-surface/25 backdrop-blur">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                    {s.eyebrow}
                  </p>
                  <h2 className="font-display text-5xl leading-[0.98] text-balance sm:text-6xl xl:text-7xl">{s.title}</h2>
                  <p className="max-w-lg text-lg text-surface/85">{s.body}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <Link href={s.primary.href} className={buttonClass("inverse")}>
                      {s.primary.label}
                    </Link>
                    <Link href={s.secondary.href} className={buttonClass("outline-inverse")}>
                      {s.secondary.label}
                    </Link>
                  </div>
                </div>
                <div className={`relative flex items-center justify-center transition-[transform,opacity] duration-700 ${active ? "scale-100" : "scale-95"}`}>
                  {s.visual}
                </div>
              </div>
            );
          })}
        </div>

        {/* Controls */}
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 pb-6 sm:px-10 sm:pb-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-controls={regionId}
              className="inline-flex size-10 items-center justify-center rounded-full bg-surface/12 ring-1 ring-surface/25 backdrop-blur transition-colors hover:bg-surface/20 focus-visible:outline-2 focus-visible:outline-surface"
            >
              <span className="sr-only">Previous slide</span>
              <IconArrowLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-controls={regionId}
              className="inline-flex size-10 items-center justify-center rounded-full bg-surface/12 ring-1 ring-surface/25 backdrop-blur transition-colors hover:bg-surface/20 focus-visible:outline-2 focus-visible:outline-surface"
            >
              <span className="sr-only">Next slide</span>
              <IconArrowRight size={18} />
            </button>
          </div>
          <ol className="flex flex-1 items-center justify-center gap-2" aria-label="Slides">
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === index ? "true" : undefined}
                  className="group flex h-8 items-center focus-visible:outline-2 focus-visible:outline-surface"
                >
                  <span className="sr-only">
                    Slide {i + 1}: {s.eyebrow}
                  </span>
                  <span className="relative block h-1 w-10 overflow-hidden rounded-full bg-surface/30 sm:w-16">
                    <span
                      className="absolute inset-y-0 left-0 rounded-full bg-surface"
                      style={{ width: i < index ? "100%" : i === index ? `${(reduced || !playing ? 1 : progress) * 100}%` : "0%" }}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {!reduced ? (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex size-10 items-center justify-center rounded-full bg-surface/12 ring-1 ring-surface/25 backdrop-blur transition-colors hover:bg-surface/20 focus-visible:outline-2 focus-visible:outline-surface"
            >
              <span className="sr-only">{playing ? "Pause slides" : "Play slides"}</span>
              {playing ? <IconPause size={18} /> : <IconPlay size={18} />}
            </button>
          ) : (
            <span className="size-10" />
          )}
        </div>
      </div>
    </section>
  );
}
