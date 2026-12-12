"use client";
import { useCallback, useState } from "react";
import { asset } from "@/lib/assets";
import Camera from "./Camera";
import Tracker, { type TrackerStatus } from "./Tracker";

type Mode = "start" | "camera" | "photo";

/** `note` is an optional line on the start screen, used by the hosted preview. */
export default function TryOnApp({ note }: { note?: string }) {
  const [mode, setMode] = useState<Mode>("start");
  const [source, setSource] = useState<HTMLVideoElement | HTMLImageElement | null>(null);
  const [status, setStatus] = useState<TrackerStatus>("loading");
  const [message, setMessage] = useState("");

  const showPhoto = useCallback((url: string) => {
    const image = new Image();
    image.onload = () => { setSource(image); if (url.startsWith("blob:")) URL.revokeObjectURL(url); };
    image.onerror = () => setMessage("That file couldn't be opened. Try a JPG or PNG.");
    image.src = url;
    setMessage("");
    setMode("photo");
  }, []);

  const cameraFailed = useCallback((text: string) => {
    setMessage(text);
    setMode("start");
    setSource(null);
  }, []);

  const back = () => { setMode("start"); setSource(null); setMessage(""); };

  const hint =
    status === "loading" ? "Loading face tracking…"
    : status === "no-face" ? "Move closer and face the camera"
    : status === "error" ? "The try-on couldn't start in this browser. Try another browser." : "";

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <div className={mode === "start" ? "hidden" : "absolute inset-0 bg-ink"}>
        <Tracker source={source} onStatus={setStatus} />
      </div>
      {mode === "camera" && <Camera onReady={setSource} onError={cameraFailed} />}

      {mode === "start" ? (
        <section className="mx-auto flex h-full max-w-md flex-col justify-center gap-4 px-6">
          <p className="text-sm font-bold text-teal">Lumen Optics</p>
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">See the frames on your own face.</h1>
          {message && <p role="alert" className="rounded-2xl bg-amber/25 p-3 text-base">{message}</p>}
          <button onClick={() => { setMessage(""); setMode("camera"); }} className="rounded-full bg-teal px-6 py-4 text-lg font-bold text-white">
            Try on with camera
          </button>
          <label className="cursor-pointer rounded-full border-2 border-teal px-6 py-4 text-center text-lg font-bold text-teal focus-within:ring-4 focus-within:ring-amber">
            Upload a photo
            <input type="file" accept="image/*" className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) showPhoto(URL.createObjectURL(f)); e.target.value = ""; }} />
          </label>
          <button onClick={() => showPhoto(asset("samples/sample-1.jpg"))} className="py-2 text-base font-bold underline underline-offset-4">
            Use the sample face
          </button>
          <p className="text-sm text-ink/70">Your photo never leaves your device.</p>
          {note && <p className="rounded-2xl bg-teal/10 p-3 text-sm">{note}</p>}
        </section>
      ) : (
        <>
          <button onClick={back} className="absolute left-3 top-3 rounded-full bg-paper px-5 py-2 text-base font-bold shadow">Back</button>
          {hint && (
            <p role="status" className="absolute inset-x-4 bottom-8 mx-auto w-fit rounded-full bg-amber px-5 py-3 text-center text-base font-bold text-ink shadow">{hint}</p>
          )}
        </>
      )}
    </main>
  );
}
