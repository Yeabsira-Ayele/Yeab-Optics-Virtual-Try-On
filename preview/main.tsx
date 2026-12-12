import { createRoot } from "react-dom/client";
import TryOnApp from "../src/components/TryOnApp";

// Preview hosting can't serve a .task file, so the model is stored as base64 text and decoded here.
const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.endsWith("face_landmarker.task")) return realFetch(input, init);
  const response = await realFetch(url.replace(/task$/, "txt"));
  if (!response.ok) return response;
  return new Response(Uint8Array.from(atob(await response.text()), (c) => c.charCodeAt(0)));
};

createRoot(document.getElementById("root")!).render(
  <TryOnApp note="Preview of step 1. This hosted preview can't open the camera, so use the sample face or upload a photo. The camera works once deployed." />,
);
