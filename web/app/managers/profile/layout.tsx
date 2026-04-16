import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mon Profil | Administration",
  description: "Gérez vos informations de profil et paramètres",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
