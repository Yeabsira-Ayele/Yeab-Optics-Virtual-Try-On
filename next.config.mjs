/** Everything is served from this origin. The CSP makes the browser enforce that nothing is sent elsewhere. */
const dev = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  `connect-src 'self'${dev ? " ws:" : ""}`,
].join("; ");

export default {
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "Permissions-Policy", value: "camera=(self)" },
    ] }];
  },
};
