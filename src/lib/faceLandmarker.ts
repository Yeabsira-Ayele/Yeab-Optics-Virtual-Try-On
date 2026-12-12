import { FaceLandmarker } from "@mediapipe/tasks-vision";
import { asset } from "./assets";

let pending: Promise<FaceLandmarker> | null = null;

/** Loads Face Landmarker once. Tries the GPU first and falls back to the CPU. */
export function loadFaceLandmarker(): Promise<FaceLandmarker> {
  pending ??= (async () => {
    const fileset = {
      wasmLoaderPath: asset("mediapipe/vision_wasm_internal.js"),
      wasmBinaryPath: asset("mediapipe/vision_wasm_internal.wasm"),
    };
    const create = (delegate: "GPU" | "CPU") =>
      FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: asset("models/face_landmarker.task"), delegate },
        runningMode: "IMAGE",
        numFaces: 1,
        outputFacialTransformationMatrixes: true,
      });
    return create("GPU").catch(() => create("CPU"));
  })().catch((error) => {
    pending = null; // allow a retry
    throw error;
  });
  return pending;
}
