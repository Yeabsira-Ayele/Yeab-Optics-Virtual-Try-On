"use client";
import { useEffect, useRef } from "react";

interface Props {
  onReady: (video: HTMLVideoElement) => void;
  onError: (message: string) => void;
}

/** Opens the front camera into a hidden video element. Frames are only ever read on this device. */
export default function Camera({ onReady, onError }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotSupportedError");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        const video = ref.current;
        if (cancelled || !video) return stream.getTracks().forEach((t) => t.stop());
        video.srcObject = stream;
        await video.play();
        if (!cancelled) onReady(video);
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof DOMException ? error.name : "";
        onError(
          name === "NotAllowedError"
            ? "Camera access is blocked. Upload a photo instead."
            : "The camera isn't available here. Upload a photo instead.",
        );
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onReady, onError]);

  return <video ref={ref} playsInline muted className="pointer-events-none absolute size-px opacity-0" />;
}
