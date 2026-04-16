import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestion des Commandes",
  description: "Suivi et gestion des commandes clients",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
