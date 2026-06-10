import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Mes Produits",
  description: "Gérez votre catalogue de produits",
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

export default function ManagerProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
