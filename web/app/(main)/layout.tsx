'use client';

import { Suspense } from 'react';
import { MainLoader } from '@/src/components/shared/main-loader';
import { WebSocketProvider } from '@/src/contexts/WebSocketContext';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WebSocketProvider>
      <Suspense fallback={<MainLoader />}>
        <main className='min-h-full flex flex-col'>{children}</main>
      </Suspense>
    </WebSocketProvider>
  );
}
