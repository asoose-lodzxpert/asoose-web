import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static HTML export -> `out/` folder (upload to go54 public_html)
  output: "export",
  trailingSlash: true,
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
