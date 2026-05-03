import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Gestion des Catégories',
  description: 'Gérez les catégories de produits',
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

export default function CategoriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
