import type { NextConfig } from "next";

/**
 * Word-Up ships as a fully static site on GitHub Pages at
 * https://dankane2029.github.io/word-up/, so every route is prerendered to
 * plain HTML at build time and there is no server at runtime.
 */
const nextConfig: NextConfig = {
  output: "export",

  // The site is served from a repository subpath, not the domain root.
  basePath: "/word-up",

  // Pages has no image optimizer, so `next/image` must not emit /_next/image URLs.
  images: { unoptimized: true },

  // Emit `about/index.html` rather than `about.html` so static hosts resolve
  // directory-style URLs without per-host rewrite rules.
  trailingSlash: true,

  reactStrictMode: true,
};

export default nextConfig;
