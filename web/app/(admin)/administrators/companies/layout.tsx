import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion des Entreprises Partenaires",
  description: "Gérez les entreprises et organisations partenaires",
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

export default function CompaniesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
