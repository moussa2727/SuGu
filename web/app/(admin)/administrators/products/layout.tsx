import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion des Produits de la plateforme",
  description: "Catalogue et gestion des produits et services",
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

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
