"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  classifyCameraError,
  getCameraSupport,
  type CameraErrorKind,
  type CameraSupport,
} from "@/lib/tryon/environment";
// Type-only import: erased at build time, so no engine code is bundled here.
import type { TryOnSession, TryOnStats } from "@/lib/tryon/engine";
import { buttonClass } from "@/components/ui/button";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

import { FramePicker } from "./frame-picker";

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "running" }
  | { kind: "error"; error: CameraErrorKind };

const noopSubscribe = () => () => {};

const ERROR_COPY: Record<CameraErrorKind, { title: string; body: string }> = {
  denied: {
    title: "Camera access was blocked",
    body: "Allow camera access for this site in your browser settings, then try again.",
  },
  "no-camera": {
    title: "No camera found",
    body: "We couldn't find a front camera on this device.",
  },
  "in-use": {
    title: "Camera is busy",
    body: "Another app may be using your camera. Close it, then try again.",
  },
  "load-failed": {
    title: "Try-on didn't load",
    body: "Check your connection, then try again.",
  },
  unknown: {
    title: "Something went wrong",
    body: "The camera couldn't start. Please try again.",
  },
};

const UNSUPPORTED_COPY: Record<Exclude<CameraSupport, "ok">, string> = {
  "in-app":
    "Live try-on doesn't work inside this app's browser. Open this page in Chrome or Safari, or upload a photo instead.",
  insecure: "Live try-on needs a secure (https) connection.",
  unsupported: "This browser can't use the camera for live try-on.",
};

const primaryButton = buttonClass("primary");
const secondaryButton = buttonClass("secondary", "md");

function PhotoFallback() {
  const [noticeShown, setNoticeShown] = useState(false);
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        className={secondaryButton}
        aria-describedby="photo-fallback-note"
        onClick={() => setNoticeShown(true)}
      >
        Upload a photo instead
      </button>
      <p id="photo-fallback-note" className="text-sm text-stone" aria-live="polite">
        {noticeShown ? "Photo try-on is coming in a later build." : ""}
      </p>
    </div>
  );
}

type Props = {
  /** Frames to offer (a product's colourways). With one, the picker is hidden. */
  frames: FrameSpec[];
  initialFrameId?: string;
  /** Start the camera on mount. Only when mounted straight from a user's tap. */
  autoStart?: boolean;
  onFrameChange?: (frame: FrameSpec) => void;
};

export function TryOnLauncher({ frames, initialFrameId, autoStart = false, onFrameChange }: Props) {
  const support = useSyncExternalStore(noopSubscribe, getCameraSupport, () => "ok" as const);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [facePresent, setFacePresent] = useState(false);
  const [stats, setStats] = useState<TryOnStats | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<TryOnSession | null>(null);
  const runIdRef = useRef(0);
  const stopButtonRef = useRef<HTMLButtonElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const wasRunningRef = useRef(false);

  const [frame, setFrame] = useState<FrameSpec>(
    () => frames.find((f) => f.id === initialFrameId) ?? frames[0],
  );
  const frameRef = useRef(frame);

  const chooseFrame = useCallback(
    (next: FrameSpec) => {
      frameRef.current = next;
      setFrame(next);
      sessionRef.current?.setFrame(next);
      onFrameChange?.(next);
    },
    [onFrameChange],
  );

  const stop = useCallback(() => {
    runIdRef.current++;
    sessionRef.current?.stop();
    sessionRef.current = null;
    setFacePresent(false);
    setStats(null);
    setPhase({ kind: "idle" });
  }, []);

  const start = useCallback(async () => {
    const container = stageRef.current;
    if (!container) return;
    const runId = ++runIdRef.current;
    setPhase({ kind: "loading" });

    let stream: MediaStream | null = null;
    try {
      // Ask for the camera straight from the tap (keeps the permission prompt
      // tied to the gesture on iOS) while the try-on code downloads in parallel.
      const streamPromise = navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      const enginePromise = import("@/lib/tryon/engine");
      stream = await streamPromise;
      const { startTryOn } = await enginePromise;
      if (runId !== runIdRef.current) throw new Error("cancelled");

      const session = await startTryOn({
        container,
        stream,
        onStats: setStats,
        frame: frameRef.current,
        onFacePresenceChange: setFacePresent,
      });
      if (runId !== runIdRef.current) {
        session.stop();
        return;
      }
      sessionRef.current = session;
      setPhase({ kind: "running" });
    } catch (error) {
      stream?.getTracks().forEach((t) => t.stop());
      if (runId !== runIdRef.current) return;
      console.error("[tryon]", error);
      setPhase({ kind: "error", error: classifyCameraError(error) });
    }
  }, []);

  // Opened from a tap (e.g. "Try on virtually"): go straight to the camera.
  // No "already started" guard: in development React mounts, unmounts and
  // remounts each component (Strict Mode). The unmount cancels the first start
  // (see the cleanup below), so the remount must start again, or the try-on
  // sits on "Starting camera…" for ever.
  // Deferred one tick so a mount that is immediately unmounted never asks for the camera.
  useEffect(() => {
    if (!autoStart || getCameraSupport() !== "ok") return;
    const timer = setTimeout(() => void start(), 0);
    return () => clearTimeout(timer);
  }, [autoStart, start]);

  // Release the camera when leaving the page.
  useEffect(() => {
    const runIds = runIdRef;
    const sessions = sessionRef;
    return () => {
      runIds.current++;
      sessions.current?.stop();
      sessions.current = null;
    };
  }, []);

  // Keep keyboard focus on a sensible control as the stage changes.
  useEffect(() => {
    if (phase.kind === "running") {
      wasRunningRef.current = true;
      stopButtonRef.current?.focus();
    } else if (phase.kind === "idle" && wasRunningRef.current) {
      wasRunningRef.current = false;
      startButtonRef.current?.focus();
    }
  }, [phase.kind]);

  const statusText =
    phase.kind === "loading"
      ? "Starting camera and loading try-on…"
      : phase.kind === "running"
        ? facePresent
          ? "Frame placed. Move your head to see it from different angles."
          : "Looking for your face. Face the camera in good light."
        : "";

  const cameraBlocked = support !== "ok";

  return (
    <section aria-labelledby="tryon-stage-heading" className="flex flex-col gap-4">
      <h2 id="tryon-stage-heading" className="sr-only">
        Live try-on
      </h2>

      <div className="relative mx-auto aspect-[3/4] w-full max-w-xl overflow-hidden rounded-2xl bg-ink sm:aspect-[4/3]">
        {/* The engine mounts <video> and <canvas> here. React renders nothing inside. */}
        <div ref={stageRef} className="absolute inset-0" />

        {phase.kind !== "running" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-ink p-6 text-center text-surface">
            {cameraBlocked ? (
              <>
                <p className="max-w-sm">{UNSUPPORTED_COPY[support]}</p>
                <div className="rounded-2xl bg-surface p-4">
                  <PhotoFallback />
                </div>
              </>
            ) : phase.kind === "error" ? (
              <>
                <div className="max-w-sm">
                  <p className="font-display text-2xl">{ERROR_COPY[phase.error].title}</p>
                  <p className="mt-2 text-surface/80">{ERROR_COPY[phase.error].body}</p>
                </div>
                <button
                  type="button"
                  onClick={start}
                  className={buttonClass("inverse")}
                >
                  Try again
                </button>
                <div className="rounded-2xl bg-surface p-4">
                  <PhotoFallback />
                </div>
              </>
            ) : (
              <>
                <p className="max-w-sm font-display text-2xl">
                  See the frame on your face, at true size.
                </p>
                <button
                  ref={startButtonRef}
                  type="button"
                  onClick={start}
                  disabled={phase.kind === "loading"}
                  aria-busy={phase.kind === "loading"}
                  className={buttonClass("inverse")}
                >
                  {phase.kind === "loading" ? "Loading…" : "Try On"}
                </button>
                <p className="max-w-xs text-sm text-surface/75">
                  Your camera video stays on this device. Nothing is uploaded or recorded.
                </p>
              </>
            )}
          </div>
        )}

        {phase.kind === "running" && showDebug && stats && (
          <dl className="absolute top-3 left-3 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 rounded-lg bg-ink/75 px-3 py-2 font-mono text-xs text-surface">
            <dt>Face</dt>
            <dd>{stats.facePresent ? "found" : "not found"}</dd>
            <dt>Iris</dt>
            <dd>{stats.irisPx.toFixed(1)} px</dd>
            <dt>Scale</dt>
            <dd>{stats.pxPerMm.toFixed(2)} px/mm</dd>
            <dt>FPS</dt>
            <dd>{stats.fps}</dd>
            <dt>Video</dt>
            <dd>
              {stats.videoWidth}×{stats.videoHeight}
            </dd>
            <dt>Delegate</dt>
            <dd>{stats.delegate}</dd>
          </dl>
        )}
      </div>

      <p role="status" aria-live="polite" className="min-h-6 text-center text-stone">
        {statusText}
      </p>

      {phase.kind === "running" && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button ref={stopButtonRef} type="button" onClick={stop} className={primaryButton}>
            Stop camera
          </button>
          <button
            type="button"
            onClick={() => setShowDebug((v) => !v)}
            aria-pressed={showDebug}
            className={secondaryButton}
          >
            {showDebug ? "Hide measurements" : "Show measurements"}
          </button>
        </div>
      )}

      {frames.length > 1 && (
        <FramePicker frames={frames} selectedId={frame.id} onSelect={chooseFrame} />
      )}

      <p className="text-center text-sm text-stone">
        Size is estimated from your iris (about 11.7 mm), so treat it as a guide. The frame
        shown is a 3D sketch of the real one.
      </p>
    </section>
  );
}
