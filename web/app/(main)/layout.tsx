// app/(main)/layout.tsx - Version optimisée

'use client';

import { Suspense } from 'react';
import { MainLoader } from '@/components/shared/main-loader';
import { useAuthStore } from '@/stores/auth.store';
import dynamic from 'next/dynamic';

// Chargement dynamique pour éviter l'hydratation mismatch
const WebSocketStatus = dynamic(
  () => import('@/components/websocket/WebSocketStatus').then(mod => mod.WebSocketStatus),
  { ssr: false }
);

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  
  return (
    <Suspense fallback={<MainLoader />}>
      {isAuthenticated && (
        <div className="fixed top-4 right-4 z-50">
      <WebSocketStatus compact />
        </div>
      )}
      <main className='min-h-full flex flex-col'>{children}</main>
    </Suspense>
  );
}