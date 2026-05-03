import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Gestion des Commandes de la plateforme',
  description: 'Suivi et gestion des commandes clients',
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

export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
