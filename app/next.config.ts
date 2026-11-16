import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Protótipo: renderização dinâmica simples (sem cache de componentes).
  cacheComponents: false,
  // Link temporário de compartilhamento (compartilhar.bat): libera os endereços do túnel da Cloudflare
  // tanto para os recursos do modo de desenvolvimento quanto para os botões (Server Actions).
  allowedDevOrigins: ["*.trycloudflare.com"],
  experimental: {
    serverActions: {
      allowedOrigins: ["*.trycloudflare.com"],
    },
  },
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
