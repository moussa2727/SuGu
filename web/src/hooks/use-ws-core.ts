// ============================================================================
// CORE WS HOOKS
// ============================================================================

'use client';

import { useEffect, useCallback, useRef, useState, DependencyList } from 'react';
import { Socket } from 'socket.io-client';
import { wsManager } from '@/websocket/core/ws-manager';
import { useWsStore } from '@/stores/ws.store';
import {
  WsNamespace,
  WsNamespaceState,
  WsEventMap,
  TypedSocket,
} from '@/types/ws.types';

// ─── Internal helper ──────────────────────────────────────────────────────────
// socket.io's TypeScript generics don't resolve well through our WsEventMap
// union when the namespace is a generic N. We cast to the raw Socket type for
// .on / .off / .emit calls and preserve the typed surface through our own
// function signatures instead.
function asRawSocket(socket: TypedSocket<WsNamespace> | null): Socket | null {
  return socket as unknown as Socket | null;
}

// Helper to safely handle socket.io's event listener types
type SocketEventListener = (...args: unknown[]) => void;

// ─── useWsSocket ─────────────────────────────────────────────────────────────
/**
 * Returns the typed socket for a namespace.
 * Returns null when the WS manager has not been initialized yet (pre-login).
 */
export function useWsSocket<N extends WsNamespace>(namespace: N): TypedSocket<N> | null {
  const initialized = useWsStore((s) => s.initialized);
  if (!initialized) return null;
  return wsManager.getSocket(namespace);
}

// ─── useWsStatus ─────────────────────────────────────────────────────────────
/**
 * Reactive connection status for one or all namespaces.
 */
export function useWsStatus(namespace: WsNamespace): WsNamespaceState {
  return useWsStore((s) => s.namespaces[namespace]);
}

export function useAllWsStatuses(): Record<WsNamespace, WsNamespaceState> {
  return useWsStore((s) => s.namespaces);
}

export function useIsWsConnected(namespace: WsNamespace): boolean {
  return useWsStore((s) => s.namespaces[namespace]?.status === 'connected');
}

// ─── useWsEvent ──────────────────────────────────────────────────────────────
/**
 * Subscribe to a typed server→client event on a namespace.
 * Automatically unsubscribes on unmount or when deps change.
 * The handler reference is stabilised via useRef to avoid spurious
 * re-subscriptions on every render.
 *
 * @example
 * useWsEvent('cart', 'cart:updated', (data) => {
 *   setCart(data.cart);
 * });
 */
export function useWsEvent<
  N extends WsNamespace,
  E extends keyof WsEventMap[N] & string,
>(
  namespace: N,
  event: E,
  handler: WsEventMap[N][E] extends (...args: infer A) => void
    ? (...args: A) => void
    : never,
  deps: DependencyList = [],
): void {
  const socket = useWsSocket(namespace);
  const rawSocket = asRawSocket(socket);

  // Store handler in ref to avoid unnecessary re-subscriptions
  const handlerRef = useRef(handler);
  
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!rawSocket) return;

    // Create a wrapper that calls the current handler
    // We use a type assertion to bypass socket.io's overly strict type checking
    // while maintaining our own type safety
    const wrappedHandler = ((...args: unknown[]) => {
      handlerRef.current(...args as Parameters<typeof handler>);
    }) as SocketEventListener;

    // Type assertion needed because socket.io's event types are too restrictive
    // for our generic event names
    rawSocket.on(event as string, wrappedHandler as never);
    
    return () => {
      rawSocket.off(event as string, wrappedHandler as never);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawSocket, event, ...deps]);
}

// ─── useWsEmit ───────────────────────────────────────────────────────────────
/**
 * Returns a stable fire-and-forget emit function for a namespace event.
 * Returns null when the socket is not connected.
 *
 * @example
 * const subscribeToOrder = useWsEmit('orders', 'subscribe:order');
 * subscribeToOrder?.('order-id-123');
 */
export function useWsEmit<
  N extends WsNamespace,
  E extends keyof WsEventMap[N] & string,
>(
  namespace: N,
  event: E,
): WsEventMap[N][E] extends (...args: infer A) => void
  ? ((...args: A) => void) | null
  : null {
  const socket = useWsSocket(namespace);
  const rawSocket = asRawSocket(socket);
  const isConnected = useIsWsConnected(namespace);

  return useCallback(
    (...args: unknown[]) => {
      if (!rawSocket || !isConnected) {
        console.warn(`[WS] Cannot emit '${event as string}' — ${namespace} not connected`);
        return;
      }
      rawSocket.emit(event as string, ...args);
    },
    [rawSocket, isConnected, event],
  ) as ReturnType<typeof useWsEmit<N, E>>;
}

// ─── useWsEmitWithAck ────────────────────────────────────────────────────────
/**
 * Emit with acknowledgement (socket.io ack pattern).
 * The backend @SubscribeMessage handler must return a value (not void).
 * Returns null when not connected.
 *
 * @example
 * const checkToken = useWsEmitWithAck('auth', 'auth:check-token');
 * const result = await checkToken?.();
 */
export function useWsEmitWithAck<
  N extends WsNamespace,
  E extends keyof WsEventMap[N] & string,
>(
  namespace: N,
  event: E,
): (<T = unknown>(...args: unknown[]) => Promise<T>) | null {
  const socket = useWsSocket(namespace);
  const rawSocket = asRawSocket(socket);
  const isConnected = useIsWsConnected(namespace);

  return useCallback(
    <T = unknown>(...args: unknown[]): Promise<T> => {
      if (!rawSocket || !isConnected) {
        return Promise.reject(
          new Error(`[WS] Cannot emit '${event as string}' — ${namespace} not connected`),
        );
      }
      return rawSocket.emitWithAck(event as string, ...args) as Promise<T>;
    },
    [rawSocket, isConnected, event],
  );
}

// ─── useWsPing ───────────────────────────────────────────────────────────────
/**
 * Sends a ping to the given namespace and tracks round-trip latency.
 * Useful for connection health indicators in the UI.
 */
export function useWsPing(namespace: WsNamespace): {
  ping: () => void;
  latency: number | null;
} {
  const socket = useWsSocket(namespace);
  const rawSocket = asRawSocket(socket);
  const [latency, setLatency] = useState<number | null>(null);
  const pingTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!rawSocket) return;

    const onPong = () => {
      setLatency(Date.now() - pingTimeRef.current);
    };

    rawSocket.on('pong', onPong as never);

    return () => {
      rawSocket.off('pong', onPong as never);
    };
  }, [rawSocket]);

  const ping = useCallback(() => {
    if (!rawSocket?.connected) return;
    pingTimeRef.current = Date.now();
    rawSocket.emit('ping');
  }, [rawSocket]);

  return { ping, latency };
}