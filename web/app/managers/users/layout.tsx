import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestion des Utilisateurs",
  description: "Administration des utilisateurs et permissions",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
