import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Tableau de Statistiques',
  description: 'Analyses et statistiques détaillées de la plateforme',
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

export default function AnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
