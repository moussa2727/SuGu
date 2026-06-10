import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Mes Avis",
  description: "Gérez les avis de vos produits",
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

export default function ManagerReviewsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
