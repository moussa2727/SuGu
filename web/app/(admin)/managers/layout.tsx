'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { AuthRedirectGuard } from '@/src/components/auth/AuthRedirectGuard';
import { ManagerLoader } from '@/src/components/shared/managers/manager-loader';
import { ManagerSidebar } from '@/src/components/shared/managers/manager-sidebar';
import { WebSocketProvider } from '@/src/contexts/WebSocketContext';
import { cn } from '@/src/lib/utils';

export default function ManagersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  return (
    <WebSocketProvider>
      <AuthRedirectGuard allowedRoles={['MANAGER']}>
        <div className='min-h-screen bg-linear-to-br from-gray-50 to-gray-100'>
          <ManagerSidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            basePath='/managers'
          />

          {/* Main content */}
          <main
            className={cn(
              'transition-all duration-300 min-h-screen',
              sidebarCollapsed ? 'lg:ml-0' : 'lg:ml-52',
              'ml-0'
            )}
          >
            {/* Page content with Suspense */}
            <Suspense fallback={<ManagerLoader />}>
              <div className='p-4 md:p-6 lg:p-8'>{children}</div>
            </Suspense>
          </main>
        </div>
      </AuthRedirectGuard>
    </WebSocketProvider>
  );
}
