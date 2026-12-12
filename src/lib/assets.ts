/** Where the runtime, model and sample images are served from. Empty means the site root. */
declare const process: { env: Record<string, string | undefined> };
const base = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";

export const asset = (path: string) => `${base}/${path}`;
