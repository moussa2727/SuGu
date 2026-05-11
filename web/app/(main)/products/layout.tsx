import { ReactNode } from 'react';
import { Metadata } from 'next';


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

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return (
    <>
    <div className="min-h-screen bg-gray-50">
          
      {children}
    </div>
    </>
   
  );
}