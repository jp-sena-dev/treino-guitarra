import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run build` writes the whole site to `out/`, ready for any static host.
  output: "export",
  // Each page becomes a folder with an index.html, which every host understands.
  trailingSlash: true,
  // At the bottom it covers a tab. It only exists on `npm run dev`.
  devIndicators: { position: "top-right" },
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
