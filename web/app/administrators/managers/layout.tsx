import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestion des Managers",
  description: "Gérez les managers et leurs permissions",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function ManagersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
