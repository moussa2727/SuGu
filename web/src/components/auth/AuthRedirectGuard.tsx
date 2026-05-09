'use client';
import { useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AuthLoader } from './auth-loader';
import { useAuthStore } from '@/stores/auth.store';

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
 * 
 * @example
 * // Page publique accessible à tous
 * <AuthRedirectGuard>...</AuthRedirectGuard>
 * 
 * // Page protégée ADMIN uniquement
 * <AuthRedirectGuard allowedRoles={['ADMIN']}>...</AuthRedirectGuard>
 * 
 * // Page login (redirige si déjà connecté)
 * <AuthRedirectGuard redirectTo="/dashboard">...</AuthRedirectGuard>
 */
export function AuthRedirectGuard({
  children,
  redirectTo = '/not-found',
  allowedRoles,
  requireAuth = false,
}: AuthRedirectGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, user } = useAuthStore();

  /**
   * Détermine la redirection par défaut selon le rôle
   */
  const getDefaultRedirectByRole = useCallback((): string => {
    if (!user) return '/auth/connexion';
    
    switch (user.role) {
      case 'ADMIN':
        return '/administrators/analytics';
      case 'MANAGER':
        return '/managers/analytics';
      case 'CLIENT':
      default:
        return '/';
    }
  }, [user]);

  /**
   * Vérifie si l'utilisateur a accès selon les roles autorisés
   */
  const hasRequiredRole = useCallback((): boolean => {
    if (!allowedRoles || !user) return true;
    return allowedRoles.includes(user.role as 'ADMIN' | 'MANAGER' | 'CLIENT');
  }, [allowedRoles, user]);

  useEffect(() => {
    // Attendre le chargement
    if (isLoading) return;

    // Cas 1: Authentification requise mais utilisateur non connecté
    if (requireAuth && (!isAuthenticated || !user)) {
      console.log(`[AuthGuard] Accès refusé à ${pathname} - non authentifié, redirection vers /auth/connexion`);
      router.replace('/auth/connexion');
      return;
    }

    // Cas 2: Rôle requis mais utilisateur n'a pas le bon rôle
    if (allowedRoles && user && !hasRequiredRole()) {
      console.log(`[AuthGuard] Accès refusé à ${pathname} - rôle ${user.role} non autorisé (requis: ${allowedRoles.join(', ')})`);
      router.replace(redirectTo);
      return;
    }

    // Cas 3: Page d'auth (login/register) - rediriger si déjà connecté
    if (!allowedRoles && !requireAuth && isAuthenticated && user) {
      const targetPath = redirectTo === '/not-found' 
        ? getDefaultRedirectByRole() 
        : redirectTo;
      
      console.log(`[AuthGuard] Redirection depuis ${pathname} vers ${targetPath} (utilisateur déjà connecté)`);
      router.replace(targetPath);
    }

    // Cas 4: Tout est OK - afficher les enfants
  }, [
    isAuthenticated,
    isLoading,
    user,
    router,
    pathname,
    redirectTo,
    allowedRoles,
    requireAuth,
    hasRequiredRole,
    getDefaultRedirectByRole,
  ]);

  // Afficher le loader pendant la vérification
  if (isLoading) {
    return <AuthLoader />;
  }

  // Si authentification requise et pas de user, ne pas afficher
  if (requireAuth && !user) {
    return <AuthLoader />;
  }

  // Si role requis et pas le bon, ne pas afficher
  if (allowedRoles && user && !hasRequiredRole()) {
    return null;
  }

  return <>{children}</>;
}