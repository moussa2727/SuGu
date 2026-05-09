// ============================================================================
// SESSION UTILS - Gestion du sessionId pour panier anonyme
// ============================================================================
// utils/session.ts

const SESSION_KEY = 'anonymous_session_id';

/**
 * Récupère ou crée un identifiant de session unique pour le panier anonyme
 */
export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

/**
 * Supprime l'identifiant de session (après fusion ou logout)
 */
export function clearSessionId(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
}

/**
 * Vérifie si un sessionId existe
 */
export function hasSessionId(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem(SESSION_KEY);
}