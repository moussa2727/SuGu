import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gestion des Stocks - SuGu',
  description: 'Gérez le stock de vos produits',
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

export default function StocksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
