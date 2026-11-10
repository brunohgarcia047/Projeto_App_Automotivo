import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Protótipo: renderização dinâmica simples (sem cache de componentes).
  cacheComponents: false,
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
