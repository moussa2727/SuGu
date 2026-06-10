import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion de Mon Entreprise",
  description: "Gérez votre entreprise et ses informations",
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
