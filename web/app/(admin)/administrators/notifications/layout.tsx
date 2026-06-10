import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SuGu - Gestion des Notifications",
  description: "Administration des notifications de la plateforme",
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

export default function NotificationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
