import type { Metadata } from "next";

// Métadonnées SEO pour toutes les pages gestionnaires (noindex, nofollow)
export const gestionnairesMetadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  icons: {
    icon: "/favicon.png",
  },
};
