import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion des Utilisateurs de la plateforme",
  description: "Administration des utilisateurs et permissions",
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

export default function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
