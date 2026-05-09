'use client';

// app/(admin)/administrators/layout.tsx


import * as React from 'react';
import { Suspense, useEffect, useState } from 'react';
import { AuthRedirectGuard } from '@/components/auth/AuthRedirectGuard';
import { AdministratorsLoader } from '@/components/shared/admin/admin-loader';
import { AdminSidebar } from '@/components/shared/admin/admin-sidebar';
import { cn } from '@/lib/utils';
import { useWsStore } from '@/websocket';
import { useAuthStore } from '@/stores/auth.store';

export default function AdministratorsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { connectNamespace, initialized } = useWsStore();
  // FIX: read accessToken so it is forwarded to each connectNamespace call.
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    
    if (!initialized || !accessToken) return;

    connectNamespace('companies', accessToken);
    connectNamespace('stock', accessToken);
    connectNamespace('reviews', accessToken);
    connectNamespace('analytics', accessToken);
    connectNamespace('contacts', accessToken);
    connectNamespace('categories', accessToken);
    connectNamespace('products', accessToken);
    connectNamespace('users', accessToken);
    connectNamespace('orders', accessToken);
  }, [initialized, accessToken, connectNamespace]);

  return (
    <AuthRedirectGuard allowedRoles={['ADMIN']} redirectTo='/auth/connexion'>
      <div className='relative min-h-screen w-full'>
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