// Builds the same components into a static, relative-path bundle for a hosted preview.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const out = "preview-dist";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: ["preview/main.tsx"], bundle: true, minify: true, format: "iife", outfile: `${out}/app.js`,
  jsx: "automatic", tsconfig: "tsconfig.json",
  define: { "process.env.NEXT_PUBLIC_ASSET_BASE": '"."', "process.env.NODE_ENV": '"production"' },
});
execFileSync("npx", ["tailwindcss", "-i", "src/app/globals.css", "-o", `${out}/app.css`, "--minify"]);
for (const dir of ["mediapipe", "models", "samples"]) await cp(`public/${dir}`, `${out}/${dir}`, { recursive: true });
const model = `${out}/models/face_landmarker`;
await writeFile(`${model}.txt`, (await readFile(`${model}.task`)).toString("base64"));
await rm(`${model}.task`);
await writeFile(`${out}/index.html`, `<title>Lumen Optics try-on</title>
<meta name="claude:search" content="Virtual glasses try-on demo for the fictional eyewear brand Lumen Optics. Upload a photo or use a computer-generated sample face to see 3D glasses placed on it. Step 1 preview.">
<link rel="stylesheet" href="app.css">
<div id="root"></div>
<script src="app.js"></script>
`);
