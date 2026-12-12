// Usage: node scripts/faces/render.mjs <outDir> [test]
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const { chromium } = createRequire(import.meta.url)("playwright"); // dev tool only
const [out = "public/samples", mode] = process.argv.slice(2);
const bundle = await build({ entryPoints: ["scripts/faces/head.ts"], bundle: true, write: false, format: "iife", globalName: "heads" });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
await page.setContent("<body></body>");
await page.addScriptTag({ content: bundle.outputFiles[0].text });
await mkdir(out, { recursive: true });
const sweep = Object.fromEntries(Array.from({ length: 90 }, (_, i) => [`v${String(i).padStart(3, "0")}`, { yaw: 28 * Math.sin((i / 90) * Math.PI * 2), distance: 62 }]));
const shots = mode === "video" ? sweep : mode === "test"
  ? { front: {}, "yaw-left": { yaw: -28 }, "yaw-right": { yaw: 28 }, "pitch-down": { pitch: 16 }, roll: { roll: 15 }, far: { distance: 130 } }
  : { "sample-1": {} };
for (const [name, pose] of Object.entries(shots)) {
  const url = await page.evaluate((p) => window.heads.renderFace(window.heads.LOOKS.one, p), pose);
  await writeFile(`${out}/${name}.jpg`, Buffer.from(url.split(",")[1], "base64"));
}
await browser.close();
