import { ReactNode } from 'react';
import { WebSocketProvider } from '@/src/contexts/WebSocketContext';
import { AuthProvider } from '@/src/providers/AuthProvider';
import './globals.css';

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
        <AuthProvider>
          <WebSocketProvider>{children}</WebSocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
