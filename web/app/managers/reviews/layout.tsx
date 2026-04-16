import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestion des Avis",
  description: "Modération et gestion des avis clients",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function ReviewsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
