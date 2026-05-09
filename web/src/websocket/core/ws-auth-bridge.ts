// ============================================================================
// AUTH STORE INTEGRATION — WS lifecycle helpers
// ============================================================================
// The WS lifecycle (initialize / teardown) is driven exclusively by WsProvider.
// This module exposes onTokenRefreshed(), called by your auth interceptor after
// a successful token refresh so all sockets re-handshake with the new token.
// ============================================================================

import { wsManager } from './ws-manager';

/**
 * Call this from your HTTP auth interceptor after a silent token refresh
 * succeeds. Pass the new accessToken so every socket re-handshakes with
 * the updated credentials.
 */
export function onTokenRefreshed(accessToken: string): void {
  void wsManager.reconnectAll(accessToken);
}