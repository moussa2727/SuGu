// websocket/core/ws-auth-bridge.ts
// ============================================================================
// Pont entre l'auth store et les sockets Socket.IO
// Permet à ApiClient et AuthProvider de notifier les sockets lors d'un
// refresh de token ou d'un logout, sans importer le ws store directement.
// ============================================================================

type TokenCallback = (token: string) => void;
type LogoutCallback = () => void;

const tokenSubscribers: TokenCallback[] = [];
const logoutSubscribers: LogoutCallback[] = [];

/** Appelé par ApiClient ou AuthProvider quand un nouveau token est obtenu */
export function onTokenRefreshed(token: string): void {
  tokenSubscribers.forEach((cb) => cb(token));
}

/** Appelé par ApiClient ou AuthProvider lors d'un logout/session expirée */
export function onLogout(): void {
  logoutSubscribers.forEach((cb) => cb());
}

/** Enregistre un callback à appeler quand le token est rafraîchi */
export function subscribeToTokenRefresh(cb: TokenCallback): () => void {
  tokenSubscribers.push(cb);
  return () => {
    const idx = tokenSubscribers.indexOf(cb);
    if (idx !== -1) tokenSubscribers.splice(idx, 1);
  };
}

/** Enregistre un callback à appeler lors d'un logout */
export function subscribeToLogout(cb: LogoutCallback): () => void {
  logoutSubscribers.push(cb);
  return () => {
    const idx = logoutSubscribers.indexOf(cb);
    if (idx !== -1) logoutSubscribers.splice(idx, 1);
  };
}
