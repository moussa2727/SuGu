// app/layout.tsx
import { ReactNode } from 'react';
import { Metadata } from 'next';
import { AuthProvider } from '@/providers/AuthProvider';
import { CartProvider } from '@/providers/CartProvider';
import './globals.css';
import { WsProvider } from '@/providers/ws.provider';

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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='fr'>
      <body>
        <WsProvider>
          <AuthProvider />
          <CartProvider>
            {children}
          </CartProvider>
        </WsProvider>
      </body>
    </html>
  );
}