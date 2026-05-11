'use client';

// app/(admin)/administrators/layout.tsx

import * as React from 'react';
import { Suspense, useEffect, useState } from 'react';
import { AuthRedirectGuard } from '@/components/auth/AuthRedirectGuard';
import { AdministratorsLoader } from '@/components/shared/admin/admin-loader';
import { AdminSidebar } from '@/components/shared/admin/admin-sidebar';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { WebSocketStatus } from '@/components/websocket/WebSocketStatus';
import { useWsStore } from '@/stores/ws.store';

export default function AdministratorsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { initialized } = useWsStore();
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    setIsMounted(true);
  }, []);

 
  useEffect(() => {
    if (!initialized || !accessToken) return;
    
    // Simple log pour debug
    if (process.env.NODE_ENV === 'development') {
      console.log('[Admin Layout] WebSocket initialized, accessToken present');
    }
  }, [initialized, accessToken]);

  return (
    <AuthRedirectGuard allowedRoles={['ADMIN']} redirectTo='/auth/connexion'>
      <div className='relative min-h-screen w-full'>
        <div className="fixed top-4 right-4 z-50">
            <WebSocketStatus compact />
        </div>
        
        <AdminSidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          basePath='/administrators'
        />

        <main
          className={cn(
            'transition-all duration-300 ease-in-out min-h-screen',
            'ml-0',
            sidebarCollapsed ? 'lg:ml-13' : 'lg:ml-52',
          )}
        >
          <Suspense
            fallback={
              <div className='flex items-center justify-center min-h-[calc(100vh-73px)]'>
                <AdministratorsLoader />
              </div>
            }
          >
            <div
              className={cn(
                'p-6 md:p-8 lg:p-10 transition-all duration-500',
                isMounted &&
                  'animate-in fade-in slide-in-from-bottom-4 duration-500',
              )}
            >
              {children}
            </div>
          </Suspense>
        </main>
      </div>
    </AuthRedirectGuard>
  );
}