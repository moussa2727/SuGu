import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Gestion des Messages de la Plateforme',
  description: 'Gérez les messages et communications',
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

export default function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
