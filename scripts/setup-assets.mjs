// Copies the MediaPipe WASM runtime into public/ and downloads the face model (about 3.7 MB) once.
// Both are then served from your own site, so visitors never contact a third party.
import { cp, mkdir, stat, writeFile } from "node:fs/promises";

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const MODEL = "public/models/face_landmarker.task";

await mkdir("public/mediapipe", { recursive: true });
await mkdir("public/models", { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"])
  await cp(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/mediapipe/${f}`);

if (!(await stat(MODEL).catch(() => null))) {
  console.log("Downloading face model...");
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`Model download failed: ${res.status}`);
  await writeFile(MODEL, Buffer.from(await res.arrayBuffer()));
}
