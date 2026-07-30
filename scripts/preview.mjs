#!/usr/bin/env node
/**
 * Serves the static export the way GitHub Pages does — under the `/word-up`
 * base path — so basePath and asset-URL problems surface locally.
 *
 * `next start` cannot be used with `output: "export"`, and serving `out/` at the
 * domain root would hide exactly the class of bug this guards against: every
 * `/_next/*` URL in the built HTML is prefixed with `/word-up`, so at the root
 * the page loads with no CSS or JS.
 *
 * Usage: npm run build && npm run preview
 */

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BASE_PATH = "/word-up";
const PORT = Number(process.env.PORT ?? 8080);
const ROOT = fileURLToPath(new URL("../out", import.meta.url));

const CONTENT_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".ico", "image/x-icon"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".webp", "image/webp"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
  [".txt", "text/plain; charset=utf-8"],
]);

/**
 * Resolves a URL pathname to a file inside `out/`, or null if nothing matches.
 *
 * @param {string} pathname
 * @returns {Promise<string | null>}
 */
async function resolveFile(pathname) {
  // Block traversal outside out/ before touching the filesystem.
  const relative = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const target = resolve(join(ROOT, relative));
  if (target !== ROOT && !target.startsWith(ROOT + "/")) {
    return null;
  }

  // `trailingSlash: true` means directories carry an index.html.
  const candidates = target.endsWith("/")
    ? [join(target, "index.html")]
    : [target, join(target, "index.html"), `${target}.html`];

  for (const candidate of candidates) {
    try {
      const stats = await stat(candidate);
      if (stats.isFile()) return candidate;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", `http://localhost:${PORT}`);

  if (pathname === "/" || pathname === BASE_PATH) {
    response.writeHead(302, { Location: `${BASE_PATH}/` });
    response.end();
    return;
  }

  if (!pathname.startsWith(`${BASE_PATH}/`)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(`Not found. The site is served under ${BASE_PATH}/\n`);
    return;
  }

  const file = await resolveFile(pathname.slice(BASE_PATH.length));
  if (!file) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found\n");
    return;
  }

  response.writeHead(200, {
    "Content-Type": CONTENT_TYPES.get(extname(file)) ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(file).pipe(response);
});

server.listen(PORT, () => {
  console.log(`Serving out/ at http://localhost:${PORT}${BASE_PATH}/`);
});
