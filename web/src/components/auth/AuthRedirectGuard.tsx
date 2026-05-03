'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthLoader } from '@/src/components/auth/auth-loader';
import { useAuthStore } from '@/src/stores/authStore';

interface AuthRedirectGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
  allowedRoles?: ('ADMIN' | 'MANAGER' | 'CLIENT')[];
  requireAuth?: boolean;
}

/**
 * Guard multifonction:
 * - Sans allowedRoles: redirige les utilisateurs déjà authentifiés (pour pages auth)
 * - Avec allowedRoles: vérifie que l'utilisateur a le rôle requis (pour pages protégées)
 * - redirectTo par défaut vers /not-found pour maintenir l'ambiguité
 */
export function AuthRedirectGuard({
  children,
  redirectTo = '/not-found',
  allowedRoles,
  requireAuth = false,
}: AuthRedirectGuardProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    // Si requireAuth est true, vérifier que l'utilisateur est connecté
    if (requireAuth && (!isAuthenticated || !user)) {
      router.push('/auth/connexion');
      return;
    }

    // Si allowedRoles est défini, vérifier le rôle
    if (allowedRoles && user) {
      if (!allowedRoles.includes(user.role as 'ADMIN' | 'MANAGER' | 'CLIENT')) {
        router.replace(redirectTo);
        return;
      }
    }

    // Comportement original: rediriger si déjà connecté (pour pages auth)
    if (!allowedRoles && isAuthenticated && user) {
      let targetPath = redirectTo;

      switch (user.role) {
        case 'ADMIN':
          targetPath = '/administrators/analytics';
          break;
        case 'MANAGER':
          targetPath = '/managers/analytics';
          break;
        case 'CLIENT':
        default:
          targetPath = '/';
          break;
      }

      router.replace(targetPath);
    }
  }, [
    isAuthenticated,
    isLoading,
    user,
    router,
    redirectTo,
    allowedRoles,
    requireAuth,
  ]);

  // Afficher le loader pendant la vérification
  if (isLoading) {
    return <AuthLoader />;
  }

  return <>{children}</>;
}
