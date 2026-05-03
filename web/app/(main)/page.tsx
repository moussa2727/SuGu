import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'SuGu - Marketplace en ligne',
  description: 'Découvrez notre marketplace avec des milliers de produits',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: '/favicon.png',
  },
};

export default function Home() {
  // Rediriger vers la page des produits
  redirect('/products');
}
