import type { NextConfig } from "next";

// Two ways to host:
// - Vercel (default): normal Next.js build, includes the /api/ask route that calls Claude.
// - GitHub Pages: STATIC_EXPORT=1 builds a plain static site (no AI; the Ask box is hidden).
// BASE_PATH is set only when hosting under a sub-path, e.g. GitHub Pages at /ontrack.
const basePath = process.env.BASE_PATH || "";
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const } : {}),
  basePath,
  env: { NEXT_PUBLIC_AI_ENABLED: staticExport ? "0" : "1", NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
