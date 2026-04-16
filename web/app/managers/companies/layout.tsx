import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestion des Entreprises",
  description: "Gérez les entreprises et organisations partenaires",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function CompaniesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
