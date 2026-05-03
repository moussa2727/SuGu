import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Configuration Turbopack (pour le développement)
  turbopack: {
    resolveExtensions: ['.tsx', '.ts', '.jsx', '.js'],
  },

  // Redirections API (fonction séparée)
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:10000/api/:path*', // ← backend NestJS
      },
      {
        source: '/socket.io/:path*',
        destination: 'http://localhost:10000/socket.io/:path*', // ← WebSocket
      },
    ];
  },

  reactStrictMode: true,

  // Optimisations supplémentaires
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? {
            exclude: ['warn', 'error'], // Garde les warnings et erreurs
          }
        : false,
  },

  // Configuration expérimentale
  experimental: {
    optimizeServerReact: true,
  },
};

export default nextConfig;
