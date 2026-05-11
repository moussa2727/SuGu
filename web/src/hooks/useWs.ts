// hooks/useWs.ts
// ============================================================================
// Hook principal WebSocket.
// Fournit : on(), emit(), emitWithAck(), connectionState, isConnected.
// Toutes les API sont typées via WsEventMap.
// ============================================================================

import { useEffect, useCallback } from 'react';
import { useWsStore } from '@/stores/ws.store';
import type { WsNamespace, WsConnectionState, WsEventMap } from '@/types/ws.types';

export interface UseWsOptions {
  /** Si true, log les événements reçus dans la console (dev only) */
  debug?: boolean;
}

export interface UseWsReturn {
  /** État de connexion du namespace */
  connectionState: WsConnectionState | null;
  /** Raccourci : socket connecté ? */
  isConnected: boolean;
  /**
   * Écouter un événement entrant.
   * Le listener est auto-nettoyé au unmount.
   */
  on: <E extends keyof WsEventMap>(
    event: E,
    handler: (payload: WsEventMap[E]) => void,
  ) => void;
  /** Émettre un événement vers le serveur */
  emit: (event: string, payload?: unknown) => void;
  /** Émettre et attendre un acknowledgement du serveur */
  emitWithAck: <T = unknown>(event: string, payload?: unknown) => Promise<T>;
  /** Forcer une reconnexion manuelle */
  reconnect: () => void;
}

/**
 * @param namespace - Le namespace Socket.IO (ex: '/orders')
 * @param options - Options optionnelles
 *
 * @example
 * const { on, emit, isConnected } = useWs('/orders');
 *
 * useEffect(() => {
 *   on('order:created', (payload) => {
 *     toast.success(`Commande ${payload.orderNumber} créée`);
 *   });
 * }, [on]);
 */
export function useWs(namespace: WsNamespace, options: UseWsOptions = {}): UseWsReturn {
  const { debug = false } = options;

  const connectionState = useWsStore((s) => s.connections.get(namespace) ?? null);
  const isConnected = connectionState?.status === 'connected';

  const storeOn = useWsStore((s) => s.on);
  const storeEmit = useWsStore((s) => s.emit);
  const storeEmitWithAck = useWsStore((s) => s.emitWithAck);
  const reconnectNamespace = useWsStore((s) => s.reconnectNamespace);

  /**
   * on() : enregistre un listener, retourne le cleanup.
   * Stable via useCallback — peut être utilisé directement dans useEffect.
   */
  const on = useCallback(
    <E extends keyof WsEventMap>(
      event: E,
      handler: (payload: WsEventMap[E]) => void,
    ) => {
      if (debug) {
        const wrapped = (payload: WsEventMap[E]) => {
          console.debug(`[WS ${namespace}] ← ${String(event)}`, payload);
          handler(payload);
        };
        return storeOn(namespace, event, wrapped);
      }
      return storeOn(namespace, event, handler);
    },
    [namespace, storeOn, debug],
  );

  const emit = useCallback(
    (event: string, payload?: unknown) => {
      if (debug) console.debug(`[WS ${namespace}] → ${event}`, payload);
      storeEmit(namespace, event, payload);
    },
    [namespace, storeEmit, debug],
  );

  const emitWithAck = useCallback(
    <T = unknown>(event: string, payload?: unknown): Promise<T> => {
      if (debug) console.debug(`[WS ${namespace}] →(ack) ${event}`, payload);
      return storeEmitWithAck<T>(namespace, event, payload);
    },
    [namespace, storeEmitWithAck, debug],
  );

  const reconnect = useCallback(() => {
    reconnectNamespace(namespace);
  }, [namespace, reconnectNamespace]);

  return {
    connectionState,
    isConnected,
    on,
    emit,
    emitWithAck,
    reconnect,
  };
}

// ============================================================================
// Hooks spécialisés par namespace
// ============================================================================

export const useAnalyticsWs = (opts?: UseWsOptions) => useWs('/analytics', opts);
export const useAuthWs = (opts?: UseWsOptions) => useWs('/auth', opts);
export const useCartWs = (opts?: UseWsOptions) => useWs('/cart', opts);
export const useCategoriesWs = (opts?: UseWsOptions) => useWs('/categories', opts);
export const useCompaniesWs = (opts?: UseWsOptions) => useWs('/companies', opts);
export const useContactsWs = (opts?: UseWsOptions) => useWs('/contacts', opts);
export const useOrdersWs = (opts?: UseWsOptions) => useWs('/orders', opts);
export const useProductsWs = (opts?: UseWsOptions) => useWs('/products', opts);
export const useReviewsWs = (opts?: UseWsOptions) => useWs('/reviews', opts);
export const useStockWs = (opts?: UseWsOptions) => useWs('/stock', opts);
export const useUsersWs = (opts?: UseWsOptions) => useWs('/users', opts);

// ============================================================================
// Hook utilitaire : écouter un seul event avec cleanup automatique
// ============================================================================

/**
 * Écoute un événement WS et nettoie automatiquement au unmount.
 * Handler stable conseillé (useCallback).
 *
 * @example
 * useWsEvent('/orders', 'order:status_changed', (payload) => {
 *   setOrderStatus(payload.newStatus);
 * }, []);
 */
export function useWsEvent<E extends keyof WsEventMap>(
  namespace: WsNamespace,
  event: E,
  handler: (payload: WsEventMap[E]) => void,
  deps: React.DependencyList = [],
): void {
  const { on } = useWs(namespace);

  useEffect(() => {
    const cleanup = on(event, handler);
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [namespace, event, ...deps]);
}