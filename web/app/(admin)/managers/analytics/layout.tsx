import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Analytics Manager',
  description: 'Tableau de bord et statistiques de votre entreprise',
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

export default function ManagerAnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
