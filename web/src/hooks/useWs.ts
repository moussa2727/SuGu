// hooks/useWs.ts
import { useEffect, useCallback, useRef } from "react";
import { useWsStore, PUBLIC_NAMESPACES } from "@/src/stores/ws.store";
import type {
  WsNamespace,
  WsConnectionState,
  WsEventMap,
} from "@/src/types/ws.types";

export interface UseWsReturn {
  connectionState: WsConnectionState | null;
  isConnected: boolean;
  on: <E extends keyof WsEventMap>(
    event: E,
    handler: (payload: WsEventMap[E]) => void,
  ) => () => void;
  emit: (event: string, payload?: unknown) => void;
  emitWithAck: <T = unknown>(event: string, payload?: unknown) => Promise<T>;
  reconnect: () => void;
}

// File d'attente globale pour les handlers enregistrés avant l'initialisation
const pendingHandlersMap = new Map<string, Map<string, Set<Function>>>();

export function useWs(namespace: WsNamespace): UseWsReturn {
  // Sélecteurs stables — extraire uniquement les primitives/refs stables
  // pour éviter les re-renders infinis liés aux Maps Zustand
  const status = useWsStore(
    (s) => s.connections.get(namespace)?.status ?? "disconnected",
  );
  const socketId = useWsStore(
    (s) => s.connections.get(namespace)?.socketId ?? null,
  );

  const connectionState = useWsStore(
    (s) => s.connections.get(namespace) ?? null,
  );

  const isConnected = status === "connected";

  const initialized = useWsStore((s) => s.initialized);
  const publicInitialized = useWsStore((s) => s.publicInitialized);

  // Accéder aux actions via getState() pour éviter les re-renders
  // et l'erreur "Cannot read properties of undefined" pendant l'hydration
  const storeOn = useCallback(
    <E extends keyof WsEventMap>(
      event: E,
      handler: (payload: WsEventMap[E]) => void,
    ) => {
      return useWsStore.getState().on(namespace, event, handler);
    },
    [namespace],
  );

  const storeEmit = useCallback(
    (event: string, payload?: unknown) => {
      useWsStore.getState().emit(namespace, event, payload);
    },
    [namespace],
  );

  const storeEmitWithAck = useCallback(
    <T = unknown>(event: string, payload?: unknown): Promise<T> => {
      return useWsStore.getState().emitWithAck<T>(namespace, event, payload);
    },
    [namespace],
  );

  const reconnectNamespace = useCallback(() => {
    useWsStore.getState().reconnectNamespace(namespace);
  }, [namespace]);

  // Un namespace est "prêt" dès que ses sockets sont créés
  const isReady =
    initialized || (publicInitialized && PUBLIC_NAMESPACES.includes(namespace));

  const hasReplayedRef = useRef(false);

  // Rejouer les handlers mis en file d'attente une fois le namespace prêt
  useEffect(() => {
    if (!isReady || hasReplayedRef.current) return;

    const pending = pendingHandlersMap.get(namespace);
    if (pending?.size) {
      for (const [event, handlers] of pending) {
        for (const handler of handlers) {
          storeOn(event as keyof WsEventMap, handler as (payload: any) => void);
        }
      }
      pendingHandlersMap.delete(namespace);
    }
    hasReplayedRef.current = true;
  }, [isReady, namespace, storeOn]);

  const on = useCallback(
    <E extends keyof WsEventMap>(
      event: E,
      handler: (payload: WsEventMap[E]) => void,
    ): (() => void) => {
      if (isReady) {
        return storeOn(event, handler);
      }

      // Pas encore prêt → mettre en file d'attente
      if (!pendingHandlersMap.has(namespace))
        pendingHandlersMap.set(namespace, new Map());
      const eventMap = pendingHandlersMap.get(namespace)!;
      if (!eventMap.has(String(event))) eventMap.set(String(event), new Set());
      eventMap.get(String(event))!.add(handler as Function);

      return () => {
        const m = pendingHandlersMap.get(namespace);
        const s = m?.get(String(event));
        if (s) {
          s.delete(handler as Function);
          if (!s.size) m!.delete(String(event));
          if (!m!.size) pendingHandlersMap.delete(namespace);
        }
      };
    },
    [namespace, storeOn, isReady],
  );

  const emit = useCallback(
    (event: string, payload?: unknown) => {
      if (!isReady) return;
      storeEmit(event, payload);
    },
    [storeEmit, isReady],
  );

  const emitWithAck = useCallback(
    <T = unknown>(event: string, payload?: unknown): Promise<T> => {
      if (!isReady) {
        return Promise.reject(
          new Error(`WebSocket non initialisé: ${namespace}`),
        );
      }
      return storeEmitWithAck<T>(event, payload);
    },
    [namespace, storeEmitWithAck, isReady],
  );

  return {
    connectionState,
    isConnected,
    on,
    emit,
    emitWithAck,
    reconnect: reconnectNamespace,
  };
}

// Hooks spécialisés
export const useAnalyticsWs = () => useWs("/analytics");
export const useAuthWs = () => useWs("/auth");
export const useCartWs = () => useWs("/cart");
export const useCategoriesWs = () => useWs("/categories");
export const useCompaniesWs = () => useWs("/companies");
export const useContactsWs = () => useWs("/contacts");
export const useFavoritesWs = () => useWs("/favorites");
export const useOrdersWs = () => useWs("/orders");
export const useProductsWs = () => useWs("/products");
export const useReviewsWs = () => useWs("/reviews");
export const useStockWs = () => useWs("/stock");
export const useUsersWs = () => useWs("/users");

export function useWsEvent<E extends keyof WsEventMap>(
  namespace: WsNamespace,
  event: E,
  handler: (payload: WsEventMap[E]) => void,
  deps: React.DependencyList = [],
): void {
  const { on } = useWs(namespace);
  // Stabiliser le handler pour éviter les re-subscriptions à chaque render
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    return on(event, (payload) => handlerRef.current(payload));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [namespace, event, on]);
}
