import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Mon Profil",
  description: "Gérez vos informations personnelles",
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

export default function ManagerProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
