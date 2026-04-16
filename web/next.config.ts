import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:10000/api/:path*", // ← backend NestJS
      },
      {
        source: "/socket.io/:path*",
        destination: "http://localhost:10000/socket.io/:path*", // ← WebSocket
      },
    ];
  },
  reactStrictMode: true,

  // Optimisations supplémentaires
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? {
            exclude: ["warn"],
          }
        : false,
  },

  // Pour éviter le warning (optionnel)
  experimental: {
    // Désactive la vérification localStorage si ce n'est pas nécessaire
    optimizeServerReact: true,
  },
};

export default nextConfig;
