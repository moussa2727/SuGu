// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com", //  Votre domaine Cloudinary
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com", //  Format correct Unsplash
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
    // Désactiver temporairement pour debug (à retirer ensuite)
    unoptimized: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
