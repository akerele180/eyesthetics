// Copies the MediaPipe WASM runtime out of node_modules and downloads the
// Face Landmarker model, so both are served from our own origin (/mediapipe).
// No third-party request is made in the browser. Runs on `npm install`.
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "mediapipe");
const wasmSrc = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");

// Pinned model version. Bump deliberately and re-test sizing when it changes.
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const modelPath = join(outDir, "face_landmarker.task");

async function exists(path) {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}

await mkdir(join(outDir, "wasm"), { recursive: true });

// Only the non-module build is used (FilesetResolver default).
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  await copyFile(join(wasmSrc, file), join(outDir, "wasm", file));
}
console.log("[mediapipe] WASM runtime copied to public/mediapipe/wasm");

if (await exists(modelPath)) {
  console.log("[mediapipe] Model already present, skipping download");
} else {
  const res = await fetch(MODEL_URL);
  if (!res.ok) {
    console.error(`[mediapipe] Model download failed: HTTP ${res.status}`);
    process.exit(1);
  }
  await writeFile(modelPath, Buffer.from(await res.arrayBuffer()));
  console.log("[mediapipe] Model downloaded to public/mediapipe/face_landmarker.task");
}
