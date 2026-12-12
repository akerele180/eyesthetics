/**
 * Live try-on engine. Loaded with dynamic import() only after the user taps
 * "Try On", so three.js and MediaPipe never ship in the page's first load.
 *
 * Privacy: frames are read from the <video> element and processed on this
 * device only. The only network requests are for the MediaPipe runtime and
 * model, served from our own origin (/mediapipe).
 */
import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { createFrame } from "./frame-model";
import type { FrameSpec } from "./frames/catalogue";
import { OneEuroFilter } from "./one-euro";

/** Average human iris diameter (mm), used as a ruler. An estimate, not calibrated. */
export const IRIS_DIAMETER_MM = 11.7;
/** Distance from the eye to the back of the lens (mm). Typical: 12–14. */
const VERTEX_DISTANCE_MM = 12;

const MEDIAPIPE_BASE = "/mediapipe";

// Face mesh landmark indices (478-point model with irises).
const RIGHT_IRIS_CENTRE = 468; // wearer's right eye (image left)
const RIGHT_IRIS_RING = [469, 470, 471, 472];
const LEFT_IRIS_CENTRE = 473; // wearer's left eye (image right)
const LEFT_IRIS_RING = [474, 475, 476, 477];

export type TryOnStats = {
  facePresent: boolean;
  /** Smoothed iris diameter in video pixels. */
  irisPx: number;
  /** Smoothed scale: video pixels per millimetre. */
  pxPerMm: number;
  fps: number;
  delegate: "GPU" | "CPU";
  videoWidth: number;
  videoHeight: number;
};

export type TryOnOptions = {
  container: HTMLElement;
  stream: MediaStream;
  frame: FrameSpec;
  onStats?: (stats: TryOnStats) => void;
  onFacePresenceChange?: (present: boolean) => void;
};

export type TryOnSession = {
  stop: () => void;
  /** Swaps the frame without restarting the camera or tracking. */
  setFrame: (frame: FrameSpec) => void;
};

export class TryOnLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "TryOnLoadError";
  }
}

async function createLandmarker() {
  let fileset;
  try {
    fileset = await FilesetResolver.forVisionTasks(`${MEDIAPIPE_BASE}/wasm`);
  } catch (cause) {
    throw new TryOnLoadError("Could not load the face tracking runtime", { cause });
  }

  const make = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: `${MEDIAPIPE_BASE}/face_landmarker.task`,
        delegate,
      },
      runningMode: "VIDEO",
      numFaces: 1,
      outputFacialTransformationMatrixes: true,
      outputFaceBlendshapes: false,
    });

  try {
    return { landmarker: await make("GPU"), delegate: "GPU" as const };
  } catch {
    // Some devices (older Android GPUs, some WebKit builds) fail on GPU.
    try {
      return { landmarker: await make("CPU"), delegate: "CPU" as const };
    } catch (cause) {
      throw new TryOnLoadError("Could not load the face tracking model", { cause });
    }
  }
}

function distPx(a: NormalizedLandmark, b: NormalizedLandmark, w: number, h: number) {
  return Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
}

/**
 * Iris diameter in pixels for one eye. Uses the larger of the horizontal and
 * vertical ring diameters: turning the head squashes the iris horizontally,
 * tilting it squashes it vertically, but rarely both at once.
 */
function irisDiameterPx(lms: NormalizedLandmark[], ring: number[], w: number, h: number) {
  const d1 = distPx(lms[ring[0]], lms[ring[2]], w, h);
  const d2 = distPx(lms[ring[1]], lms[ring[3]], w, h);
  return Math.max(d1, d2);
}

export async function startTryOn(options: TryOnOptions): Promise<TryOnSession> {
  const { container, stream, onStats, onFacePresenceChange } = options;

  // --- Video ---------------------------------------------------------------
  const video = document.createElement("video");
  video.playsInline = true; // required on iOS
  video.muted = true;
  video.autoplay = true;
  video.setAttribute("aria-hidden", "true");
  video.className = "absolute inset-0 h-full w-full object-cover -scale-x-100";
  video.srcObject = stream;

  // --- Renderer --------------------------------------------------------------
  // The canvas uses the same object-fit and mirroring as the video, and its
  // drawing buffer has the video's aspect ratio, so 1 scene unit = 1 video px.
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className =
    "pointer-events-none absolute inset-0 h-full w-full object-cover -scale-x-100";
  canvas.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  // A soft studio environment gives metal and glossy acetate something to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f74, 0.8));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
  keyLight.position.set(0.3, 0.6, 1);
  scene.add(keyLight);

  // Orthographic camera in video pixel space: x right, y up, z toward viewer.
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -20000, 20000);

  const anchor = new THREE.Group();
  anchor.visible = false;
  scene.add(anchor);

  let frame: ReturnType<typeof createFrame> | null = null;
  const setFrame = (spec: FrameSpec) => {
    if (frame) {
      anchor.remove(frame.object);
      frame.dispose();
    }
    frame = createFrame(spec, envTexture);
    // Sit the lenses one vertex distance in front of the eyes.
    frame.object.position.z = VERTEX_DISTANCE_MM;
    anchor.add(frame.object);
  };
  setFrame(options.frame);

  let disposed = false;
  let landmarker: FaceLandmarker | null = null;
  let rafId = 0;
  let resizeObserver: ResizeObserver | null = null;

  const cleanup = () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    resizeObserver?.disconnect();
    for (const track of stream.getTracks()) track.stop();
    video.srcObject = null;
    video.remove();
    landmarker?.close();
    landmarker = null;
    frame?.dispose();
    frame = null;
    envTexture.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  try {
    container.append(video, canvas);
    const [{ landmarker: lm, delegate }] = await Promise.all([
      createLandmarker(),
      video.play(),
    ]);
    if (disposed) {
      lm.close();
      throw new Error("Try-on stopped while loading");
    }
    landmarker = lm;

    // --- Sizing --------------------------------------------------------------
    let vw = 0;
    let vh = 0;
    const syncSize = () => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return;
      // Match the drawing buffer to the displayed (cover-fitted) size, capped.
      const rect = container.getBoundingClientRect();
      const coverScale = Math.max(rect.width / w, rect.height / h) || 1;
      const pixelRatio = Math.min(2, Math.max(1, coverScale * window.devicePixelRatio));
      if (w !== vw || h !== vh || renderer.getPixelRatio() !== pixelRatio) {
        vw = w;
        vh = h;
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(w, h, false);
        camera.left = 0;
        camera.right = w;
        camera.top = 0;
        camera.bottom = -h;
        camera.updateProjectionMatrix();
      }
    };
    syncSize();
    resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(container);

    // --- Smoothing -------------------------------------------------------------
    const posFilters = [0, 1, 2].map(() => new OneEuroFilter(1.2, 0.004));
    // The true iris size is constant; only distance changes it. Smooth heavily.
    const scaleFilter = new OneEuroFilter(0.4, 0.002);
    const targetQuat = new THREE.Quaternion();
    const smoothQuat = new THREE.Quaternion();
    const poseMatrix = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpScale = new THREE.Vector3();
    let haveQuat = false;

    // --- Loop ------------------------------------------------------------------
    let lastVideoTime = -1;
    let lastTs = 0;
    let facePresent = false;
    let irisPx = 0;
    let pxPerMm = 0;
    let frames = 0;
    let fps = 0;
    let fpsWindowStart = performance.now();
    let lastStatsAt = 0;

    const setFacePresent = (present: boolean) => {
      if (present === facePresent) return;
      facePresent = present;
      anchor.visible = present;
      if (!present) {
        posFilters.forEach((f) => f.reset());
        scaleFilter.reset();
        haveQuat = false;
      }
      onFacePresenceChange?.(present);
    };

    const applyResult = (result: FaceLandmarkerResult, tSec: number) => {
      const lms = result.faceLandmarks[0];
      const matrix = result.facialTransformationMatrixes?.[0];
      if (!lms || lms.length < 478 || !matrix) {
        setFacePresent(false);
        return;
      }

      // Scale from the iris ruler.
      const rawIris =
        (irisDiameterPx(lms, RIGHT_IRIS_RING, vw, vh) +
          irisDiameterPx(lms, LEFT_IRIS_RING, vw, vh)) /
        2;
      irisPx = scaleFilter.filter(rawIris, tSec);
      pxPerMm = irisPx / IRIS_DIAMETER_MM;

      // Anchor: midpoint between the pupils, in scene pixels. Landmark z uses
      // roughly the same scale as x (normalised by image width), with smaller
      // values closer to the camera, so it is flipped to point at the viewer.
      const r = lms[RIGHT_IRIS_CENTRE];
      const l = lms[LEFT_IRIS_CENTRE];
      const raw = [
        ((r.x + l.x) / 2) * vw,
        -((r.y + l.y) / 2) * vh,
        -((r.z + l.z) / 2) * vw,
      ];
      anchor.position.set(
        posFilters[0].filter(raw[0], tSec),
        posFilters[1].filter(raw[1], tSec),
        posFilters[2].filter(raw[2], tSec),
      );

      // Head rotation from MediaPipe's pose matrix (column-major, Y up,
      // camera looking down -Z: the same axes as this scene).
      poseMatrix.fromArray(matrix.data);
      poseMatrix.decompose(tmpPos, targetQuat, tmpScale);
      if (!haveQuat) {
        smoothQuat.copy(targetQuat);
        haveQuat = true;
      } else {
        smoothQuat.slerp(targetQuat, 0.45);
      }
      anchor.quaternion.copy(smoothQuat);
      anchor.scale.setScalar(pxPerMm);

      setFacePresent(true);
    };

    const tick = () => {
      if (disposed || !landmarker) return;
      rafId = requestAnimationFrame(tick);
      syncSize();

      if (video.readyState >= 2 && video.currentTime !== lastVideoTime && vw > 0) {
        lastVideoTime = video.currentTime;
        // MediaPipe requires strictly increasing timestamps.
        const ts = Math.max(performance.now(), lastTs + 1);
        lastTs = ts;
        const result = landmarker.detectForVideo(video, ts);
        applyResult(result, ts / 1000);
        frames++;
      }

      renderer.render(scene, camera);

      const now = performance.now();
      if (now - fpsWindowStart >= 1000) {
        fps = Math.round((frames * 1000) / (now - fpsWindowStart));
        frames = 0;
        fpsWindowStart = now;
      }
      if (onStats && now - lastStatsAt > 250) {
        lastStatsAt = now;
        onStats({
          facePresent,
          irisPx,
          pxPerMm,
          fps,
          delegate,
          videoWidth: vw,
          videoHeight: vh,
        });
      }
    };
    rafId = requestAnimationFrame(tick);
  } catch (error) {
    cleanup();
    throw error;
  }

  return {
    stop: cleanup,
    setFrame: (spec) => {
      if (!disposed) setFrame(spec);
    },
  };
}
