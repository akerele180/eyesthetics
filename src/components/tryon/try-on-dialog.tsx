"use client";

import { useEffect, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

import { TryOnLauncher } from "./try-on-launcher";

type Props = {
  productName: string;
  frames: FrameSpec[];
  frameId: string;
  onFrameChange?: (frame: FrameSpec) => void;
  className?: string;
};

/**
 * "Try on virtually": a full-screen (phone) or centred (desktop) modal over the
 * product page. The launcher mounts only while open, so the try-on code and the
 * camera start after this tap and stop when the dialog closes.
 */
export function TryOnDialog({ productName, frames, frameId, onFrameChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    // Stop the page behind from scrolling while the dialog is open.
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClass("secondary", "lg", className)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.3-2h6l1.3 2h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
        Try on virtually
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="tryon-dialog-title"
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-surface p-0 text-ink backdrop:bg-ink/60 sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:max-w-3xl sm:rounded-3xl"
      >
        {open && (
          <div className="flex flex-col gap-4 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 id="tryon-dialog-title" className="font-display text-2xl">
                Try on {productName}
              </h2>
              <button
                type="button"
                onClick={close}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span className="sr-only">Close try-on</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <TryOnLauncher
              frames={frames}
              initialFrameId={frameId}
              autoStart
              onFrameChange={onFrameChange}
            />
          </div>
        )}
      </dialog>
    </>
  );
}
