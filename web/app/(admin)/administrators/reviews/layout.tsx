import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion des Avis de la plateforme",
  description: "Modération et gestion des avis clients",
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

export default function ReviewsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
