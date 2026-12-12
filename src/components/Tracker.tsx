"use client";
import { useEffect, useRef } from "react";
import type { FaceLandmarker, FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import { loadFaceLandmarker } from "@/lib/faceLandmarker";
import { computePose } from "@/lib/fit";
import { createGlassesScene } from "@/lib/scene";
import { createPoseSmoother } from "@/lib/smoothing";

export type TrackerStatus = "loading" | "found" | "no-face" | "error";

interface Props {
  source: HTMLVideoElement | HTMLImageElement | null;
  onStatus: (status: TrackerStatus) => void;
}

const MAX_SIDE = 1280;
const FRAME_MS = 1000 / 30; // process at most 30 frames per second

/**
 * Draws the picture and the glasses on two stacked canvases. Each frame is painted and tracked
 * together, so the glasses never lag behind the picture.
 */
export default function Tracker({ source, onStatus }: Props) {
  const baseRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof createGlassesScene> | null>(null);
  const live = !!source && "videoWidth" in source;

  useEffect(() => {
    try {
      sceneRef.current = createGlassesScene(glRef.current!);
    } catch (error) {
      console.error(error); // no WebGL: the picture still shows, with a message
    }
    return () => { sceneRef.current?.dispose(); sceneRef.current = null; };
  }, []);

  useEffect(() => {
    if (!source) return;
    let stopped = false;
    let frame = 0;
    const base = baseRef.current!;
    const context = base.getContext("2d")!;
    const scene = sceneRef.current;
    const smoother = createPoseSmoother();

    const paint = () => {
      const w = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
      const h = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
      const k = Math.min(1, MAX_SIDE / Math.max(w, h));
      const width = Math.round(w * k), height = Math.round(h * k);
      if (base.width !== width || base.height !== height) {
        base.width = width;
        base.height = height;
        scene?.resize(width, height);
      }
      context.drawImage(source, 0, 0, width, height);
    };

    const pose = (result: FaceLandmarkerResult) => {
      const landmarks = result.faceLandmarks[0];
      const matrix = result.facialTransformationMatrixes?.[0];
      return landmarks && matrix ? computePose(landmarks, matrix, base.width, base.height) : null;
    };

    const runVideo = (landmarker: FaceLandmarker) => {
      let lastRun = 0, lastVideoTime = -1;
      const tick = (now: number) => {
        if (stopped) return;
        frame = requestAnimationFrame(tick);
        const video = source as HTMLVideoElement;
        if (now - lastRun < FRAME_MS - 2 || video.currentTime === lastVideoTime || !video.videoWidth) return;
        lastRun = now;
        lastVideoTime = video.currentTime;
        paint();
        const found = pose(landmarker.detectForVideo(base, now));
        if (!found) smoother.reset();
        scene!.render(found && smoother.apply(found, now));
        onStatus(found ? "found" : "no-face");
      };
      frame = requestAnimationFrame(tick);
    };

    (async () => {
      onStatus("loading");
      paint();
      scene?.render(null);
      try {
        const landmarker = await loadFaceLandmarker();
        await landmarker.setOptions({ runningMode: live ? "VIDEO" : "IMAGE" });
        if (stopped) return;
        if (!scene) return onStatus("error");
        if (live) return runVideo(landmarker);
        const found = pose(landmarker.detect(base));
        scene.render(found);
        onStatus(found ? "found" : "no-face");
      } catch (error) {
        console.error(error);
        if (!stopped) onStatus("error");
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [source, live, onStatus]);

  // The camera fills the screen and is mirrored like a mirror; photos are shown whole.
  const layer = `absolute inset-0 size-full ${live ? "object-cover -scale-x-100" : "object-contain"} ${source ? "" : "invisible"}`;
  return (
    <>
      <canvas ref={baseRef} className={layer} data-testid="picture" />
      <canvas ref={glRef} className={layer} data-testid="glasses" />
    </>
  );
}
