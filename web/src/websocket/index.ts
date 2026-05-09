// ============================================================================
// WEBSOCKET MODULE — Public API
// ============================================================================

// ─── Core ─────────────────────────────────────────────────────────────────────
export { wsManager } from './core/ws-manager';
export { useWsStore } from '@/stores/ws.store';
export { WsProvider, useWsContext } from '@/providers/ws.provider';

// ─── Core hooks ───────────────────────────────────────────────────────────────
export {
  useWsSocket,
  useWsStatus,
  useAllWsStatuses,
  useIsWsConnected,
  useWsEvent,
  useWsEmit,
  useWsEmitWithAck,
  useWsPing,
} from '@/hooks/use-ws-core';

// ─── Domain hooks ─────────────────────────────────────────────────────────────
export {
  // Auth
  useAuthWs,
  // Cart
  useCartWs,
  useCartEvents,
  // Companies
  useCompanyWs,
  useCompanyEvents,
  // Orders
  useOrdersWs,
  useOrderEvents,
  // Products
  useProductsWs,
  useProductEvents,
  // Stock
  useStockWs,
  useStockEvents,
  // Reviews
  useReviewsWs,
  useReviewEvents,
  // Users
  useUsersWs,
  useUserEvents,
} from '@/hooks/use-ws-domain';

// ─── Types ────────────────────────────────────────────────────────────────────
export type {
  WsNamespace,
  WsConnectionStatus,
  WsNamespaceState,
  WsConnectionOptions,
  WsNamespaceConfig,
  WsEventMap,
  TypedSocket,
  AuthWsEvents,
  CartWsEvents,
  CompanyWsEvents,
  OrdersWsEvents,
  ProductsWsEvents,
  StockWsEvents,
  ReviewsWsEvents,
  UsersWsEvents,
} from '@/types/ws.types';