import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Mes Commandes',
  description: 'Gérez vos commandes clients',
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

export default function ManagerOrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
