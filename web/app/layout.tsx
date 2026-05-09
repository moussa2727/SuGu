// app/layout.tsx
import { ReactNode } from 'react';
import { WsProvider } from '@/websocket';
import { AuthProvider } from '@/providers/AuthProvider';
import './globals.css';
import { CartProvider } from '@/providers/CartProvider';

interface RootLayoutProps {
  children: ReactNode;
}

export const metadata = {
  title: 'SuGu',
  description: 'Marketplace en ligne',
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

export default function RootLayout({ children }: RootLayoutProps) {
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