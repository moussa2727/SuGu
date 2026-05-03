'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { AuthRedirectGuard } from '@/src/components/auth/AuthRedirectGuard';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { AdminSidebar } from '@/src/components/shared/admin/admin-sidebar';
import { WebSocketProvider } from '@/src/contexts/WebSocketContext';
import { cn } from '@/src/lib/utils';

export default function AdministratorsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <WebSocketProvider>
      <AuthRedirectGuard allowedRoles={['ADMIN']}>
        <div className='relative min-h-screen w-full'>
          <AdminSidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            basePath='/administrators'
          />

          {/* Main content */}
          <main
            className={cn(
              'transition-all duration-300 ease-in-out min-h-screen',
              'ml-0', // Pas de marge par défaut (mobile)
              // Sur desktop, la marge dépend de l'état de la sidebar
              sidebarCollapsed
                ? 'lg:ml-13' // Largeur du bouton de dépliage + padding
                : 'lg:ml-52' // Largeur de la sidebar étendue (w-52 = 13rem = 208px)
            )}
          >
            {/* Page content avec animation d'entrée */}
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
                    'animate-in fade-in slide-in-from-bottom-4 duration-500'
                )}
              >
                {children}
              </div>
            </Suspense>
          </main>

          {/* Bouton retour en haut (optionnel) */}
          <BackToTopButton />
        </div>
      </AuthRedirectGuard>
    </WebSocketProvider>
  );
}

// Composant bouton retour en haut
function BackToTopButton() {
  const [isVisible, setIsVisible] = React.useState(false);
  const toggleVisibilityRef = React.useRef<(() => void) | null>(null);
  const isMountedRef = React.useRef(true);

  React.useEffect(() => {
    isMountedRef.current = true;

    const toggleVisibility = () => {
      if (!isMountedRef.current) return;
      if (window.scrollY > 500) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    toggleVisibilityRef.current = toggleVisibility;
    window.addEventListener('scroll', toggleVisibility);

    return () => {
      isMountedRef.current = false;
      if (toggleVisibilityRef.current) {
        window.removeEventListener('scroll', toggleVisibilityRef.current);
      }
      toggleVisibilityRef.current = null;
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  if (!isVisible) return null;

  return (
    <button
      onClick={scrollToTop}
      className={cn(
        'fixed bottom-8 right-8 z-50',
        'w-12 h-12 rounded-xl',
        'bg-linear-to-r from-blue-600 to-blue-500',
        'text-white shadow-lg hover:shadow-xl',
        'flex items-center justify-center',
        'transition-all duration-300',
        'hover:scale-110 active:scale-95',
        'animate-in fade-in slide-in-from-bottom-4 duration-300'
      )}
      aria-label='Retour en haut'
    >
      <svg
        className='w-5 h-5'
        fill='none'
        stroke='currentColor'
        viewBox='0 0 24 24'
      >
        <path
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth={2}
          d='M5 10l7-7m0 0l7 7m-7-7v18'
        />
      </svg>
    </button>
  );
}
