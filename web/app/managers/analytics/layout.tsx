import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analytics - Tableau de bord",
  description: "Analyses et statistiques détaillées de la plateforme",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
