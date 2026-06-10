import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion du Stock",
  description: "Gérez les stocks et les alertes de la plateforme",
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

export default function StockLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
