import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "SuGu - Gestion des Managers d'Entreprises",
  description: 'Gérez les managers et leurs permissions',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  icons: {
    icon: '/favicon.png',
  },
};

export default function ManagersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
