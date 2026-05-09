import { Suspense } from 'react';
import { ReactNode } from 'react';
import { Metadata } from 'next';
import { MainLoader } from '@/components/shared/main-loader';
import { WsProvider } from '@/websocket';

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
    <WsProvider>
      <Suspense fallback={<MainLoader />}>
        <main className='min-h-full flex flex-col'>{children}</main>
      </Suspense>
    </WsProvider>
  );
}
