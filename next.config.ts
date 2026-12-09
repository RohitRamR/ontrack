import type { NextConfig } from "next";

// Static export: the whole app runs in the browser, so it can be hosted free (GitHub Pages, Vercel, Netlify).
// BASE_PATH is set only when hosting under a sub-path, e.g. GitHub Pages at /ontrack.
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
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
