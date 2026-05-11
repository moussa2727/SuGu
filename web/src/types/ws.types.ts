// websocket/ws.types.ts
// ============================================================================
// TYPES WEBSOCKET FRONTEND — Mirror exact des namespaces / events backend
// Basé sur BaseGateway + tous les gateways métier NestJS
// ============================================================================

// ── Rôles (mirror Prisma UserRole) ───────────────────────────────────────────
export type UserRole = 'ADMIN' | 'MANAGER' | 'CLIENT';

// ── Namespaces disponibles ────────────────────────────────────────────────────
export type WsNamespace =
  | '/auth'
  | '/analytics'
  | '/cart'
  | '/categories'
  | '/companies'
  | '/contacts'
  | '/orders'
  | '/products'
  | '/reviews'
  | '/stock'
  | '/users';

// ── Statut d'une connexion ────────────────────────────────────────────────────
export type WsConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface WsConnectionState {
  namespace: WsNamespace;
  status: WsConnectionStatus;
  socketId: string | null;
  connectedAt: Date | null;
  lastError: string | null;
  reconnectAttempts: number;
}

// ── Payload standard envoyé par BaseGateway à la connexion ───────────────────
export interface WsConnectedPayload {
  namespace: string;
  userId: string | undefined;
  role: UserRole | undefined;
  timestamp: string;
}

// ── Heartbeat ─────────────────────────────────────────────────────────────────
export interface WsPingPayload {
  timestamp: string;
  namespace: string;
}

// ── Déconnexion forcée (BaseGateway.disconnectUserSockets) ───────────────────
export interface WsForcedDisconnectPayload {
  reason: string;
}

// ============================================================================
// ANALYTICS namespace (/analytics)
// ============================================================================

export interface WsDashboardStats {
  [key: string]: unknown;
}

export interface WsCommissionData {
  [key: string]: unknown;
}

export interface WsDashboardUpdatedPayload {
  data: Partial<WsDashboardStats>;
  managerId?: string;
}

export interface WsCommissionUpdatedPayload {
  data: WsCommissionData;
  managerId: string;
}

export interface WsStockAlertPayload {
  data: {
    productId: string;
    currentStock: number;
    threshold: number;
    productName: string;
  };
  managerId: string;
}

// ============================================================================
// AUTH namespace (/auth)
// ============================================================================

export interface WsCheckTokenResponse {
  valid: boolean;
  userId?: string;
}

// ============================================================================
// CART namespace (/cart)
// ============================================================================

export interface WsCartUpdatedPayload {
  cart: unknown;
  userId: string;
  timestamp: string;
}

export interface WsCartClearedPayload {
  userId: string;
  itemCount: number;
  timestamp: string;
}

export interface WsCartConvertedPayload {
  cart: unknown;
  order: unknown;
  userId: string;
  timestamp: string;
}

export interface WsCartItemUnavailablePayload {
  productId: string;
  userId: string;
  timestamp: string;
}

export interface WsCartPriceChangedPayload {
  productId: string;
  userId: string;
  timestamp: string;
}

export interface WsOrderCreatedPayload {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  managerProfileId?: string;
  status?: string;
  timestamp: string;
}

export interface WsOrderStatusChangedPayload {
  orderId: string;
  orderNumber: string;
  oldStatus: string;
  newStatus: string;
  timestamp: string;
}

export interface WsOrderPaymentUpdatedPayload {
  orderId: string;
  orderNumber: string;
  paymentStatus: string;
  timestamp: string;
}

export interface WsOrderCancelledPayload {
  orderId: string;
  orderNumber: string;
  reason: string;
  timestamp: string;
}

// ============================================================================
// CATEGORIES namespace (/categories)
// ============================================================================

export interface WsCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  photoUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  parent?: WsCategory | null;
  children?: WsCategory[];
  managerCount?: number;
  productCount?: number;
}

export interface WsCategoriesLoadedPayload {
  categories: WsCategory[];
  timestamp: string;
}

export interface WsTreeLoadedPayload {
  tree: WsCategory[];
  timestamp: string;
}

export interface WsCategoryEventPayload {
  category: WsCategory;
  triggeredBy?: string;
  timestamp?: string;
}

export interface WsCategoryDeletedPayload {
  categoryId: string;
  triggeredBy?: string;
  timestamp?: string;
}

// ============================================================================
// COMPANIES namespace (/companies)
// ============================================================================

export interface WsCompanyUpdatedPayload {
  companyId: string;
  triggeredBy: string;
  timestamp: string;
}

export interface WsCompanyDeactivatedPayload {
  companyId: string;
  deactivatedBy: string;
  reason?: string;
  triggeredBy: string;
  timestamp: string;
}

export interface WsCompanyReactivatedPayload {
  companyId: string;
  adminId: string;
  triggeredBy: string;
  timestamp: string;
}

export interface WsInitialCompanyPayload {
  company: unknown;
}

// ============================================================================
// CONTACTS namespace (/contacts)
// ============================================================================

export interface WsContact {
  id: string;
  email: string;
  message: string;
  isRead: boolean;
  isResponded: boolean;
  createdAt: string;
}

export interface WsContactCreatedPayload {
  contact: WsContact;
  unreadCount: number;
}

export interface WsContactRespondedPayload {
  contactId: string;
  contact: WsContact;
  repliedToEmail: string;
}

export interface WsContactReadPayload {
  contactId: string;
  unreadCount: number;
}

export interface WsContactsStatisticsPayload {
  statistics: {
    total: number;
    unread: number;
    responded: number;
    pending: number;
    responseRate: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
  };
}

// ============================================================================
// ORDERS namespace (/orders)
// ============================================================================

export interface WsOrderDetail {
  id: string;
  orderNumber: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  itemsCount?: number;
}

export interface WsOrdersEventPayload {
  order: WsOrderDetail;
  triggeredBy: string;
  timestamp: string;
}

export interface WsMyOrdersPayload {
  orders: WsOrderDetail[];
  timestamp: string;
}

export interface WsOrdersSubscribedPayload {
  orderId?: string;
  type?: string;
  timestamp: string;
}

// ============================================================================
// PRODUCTS namespace (/products)
// ============================================================================

export interface WsProduct {
  id: string;
  name: string;
  slug?: string;
  reference?: string | null;
  price: number;
  discount?: number | null;
  discountPrice?: number | null;
  photoUrl: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isOutOfStock: boolean;
  totalSold?: number;
  averageRating?: number;
  reviewCount?: number;
  isActive: boolean;
  managerProfileId: string;
  categoryId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WsProductEventPayload {
  product: WsProduct;
  managerProfileId: string;
}

export interface WsProductStockAlertPayload {
  productId: string;
  currentStock: number;
  threshold: number;
}

export interface WsProductPriceChangedPayload {
  productId: string;
  oldPrice: number;
  newPrice: number;
}

// ============================================================================
// REVIEWS namespace (/reviews)
// ============================================================================

export interface WsReview {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerified: boolean;
  isVisible: boolean;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WsReviewCreatedPayload {
  review: WsReview;
  productId: string;
  managerProfileId?: string;
  triggeredBy?: string;
  timestamp: string;
}

export interface WsRatingUpdatedPayload {
  productId: string;
  averageRating: number;
  reviewCount: number;
  timestamp: string;
}

export interface WsCompanyRatingUpdatedPayload {
  managerProfileId: string;
  averageRating: number;
  ratedProductCount: number;
  timestamp: string;
}

export interface WsMyReviewsPayload {
  reviews: unknown;
  timestamp: string;
}

// ============================================================================
// STOCK namespace (/stock)
// ============================================================================

export interface WsStockAlertDetail {
  productId: string;
  currentStock: number;
  threshold: number;
  productName: string;
}

export interface WsStockAlertEventPayload {
  alert: WsStockAlertDetail;
  triggeredBy: string;
}

export interface WsStockMovementPayload {
  movement: { productId: string; quantity: number; type: 'in' | 'out' };
  productId: string;
  triggeredBy: string;
}

export interface WsStockUpdatePayload {
  productId: string;
  newStock: number;
  oldStock: number;
  triggeredBy: string;
}

export interface WsStockOutagePayload {
  productId: string;
  triggeredBy: string;
}

// ============================================================================
// USERS namespace (/users)
// ============================================================================

export interface WsUserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface WsUserProfilePayload {
  user: WsUserProfile;
  timestamp: string;
}

export interface WsUserStatisticsPayload {
  stats: {
    total: number;
    active: number;
    inactive: number;
    admin: number;
    client: number;
    manager: number;
    createdLast30Days: number;
    activeLast30Days: number;
  };
  timestamp: string;
}

export interface WsOnlineUsersPayload {
  onlineUsers: string[];
  count: number;
}

// ============================================================================
// MAP événement → payload (pour typage du hook)
// ============================================================================

export interface WsEventMap {
  // Commun à tous les namespaces
  connected: WsConnectedPayload;
  pong: WsPingPayload | void;
  forced_disconnect: WsForcedDisconnectPayload;
  error: { message: string; code?: string };

  // Analytics
  'dashboard:updated': WsDashboardUpdatedPayload;
  'commission:updated': WsCommissionUpdatedPayload;

  // Cart & Orders (cart namespace émet aussi des order events)
  'cart:updated': WsCartUpdatedPayload;
  'cart:cleared': WsCartClearedPayload;
  'cart:converted': WsCartConvertedPayload;
  'cart:item_unavailable': WsCartItemUnavailablePayload;
  'cart:price_changed': WsCartPriceChangedPayload;
  'cart:stock_changed': WsCartPriceChangedPayload;
  'cart:expired': { userId: string; timestamp: string };
  'cart:needs_refresh': { timestamp: string };
  'order:created': WsOrderCreatedPayload;
  'order:status_changed': WsOrderStatusChangedPayload;
  'order:payment_updated': WsOrderPaymentUpdatedPayload;
  'order:cancelled': WsOrderCancelledPayload;

  // Categories
  'categories:loaded': WsCategoriesLoadedPayload;
  'tree:loaded': WsTreeLoadedPayload;
  'tree:updated': WsTreeLoadedPayload;
  'category:created': WsCategoryEventPayload;
  'category:updated': WsCategoryEventPayload;
  'category:deleted': WsCategoryDeletedPayload;
  'subscribed:category': { categoryId: string; timestamp: string };

  // Companies
  'company:updated': WsCompanyUpdatedPayload;
  'company:deactivated': WsCompanyDeactivatedPayload;
  'company:reactivated': WsCompanyReactivatedPayload;
  'company:deleted': { companyId: string; triggeredBy: string; timestamp: string };
  'initial:company': WsInitialCompanyPayload;

  // Contacts
  'contact:created': WsContactCreatedPayload;
  'contact:responded': WsContactRespondedPayload;
  'contact:read': WsContactReadPayload;
  'contacts:all_read': { count: number };
  'contact:deleted': { contactId: string; permanent: boolean; unreadCount: number };
  'statistics:updated': WsContactsStatisticsPayload;
  'unread-count-update': number;
  subscribed: { channel: string; timestamp: string };
  unsubscribed: { channel: string; timestamp: string };

  // Orders
  'orders:subscribed': WsOrdersSubscribedPayload;
  'orders:unsubscribed': { orderId?: string };
  'orders:my_orders': WsMyOrdersPayload;
  'orders:manager_orders': WsMyOrdersPayload;
  'orders:recent': WsMyOrdersPayload;

  // Products
  'product:created': WsProductEventPayload;
  'product:updated': WsProductEventPayload;
  'product:deleted': { productId: string; managerProfileId: string };
  'product:activated': WsProductEventPayload & { newStatus: boolean };
  'product:deactivated': WsProductEventPayload & { newStatus: boolean };
  'product:price_changed': WsProductPriceChangedPayload;
  'product:stock_alert': WsProductStockAlertPayload;
  'products:bulk_deactivated': { managerProfileId: string; productCount: number };

  // Reviews
  'review:created': WsReviewCreatedPayload;
  'review:updated': WsReviewCreatedPayload;
  'review:deleted': { reviewId: string; productId: string; timestamp: string };
  'rating:updated': WsRatingUpdatedPayload;
  'company:rating_updated': WsCompanyRatingUpdatedPayload;
  'reviews:subscribed': { productId?: string; type?: string; timestamp: string };
  'reviews:my_reviews': WsMyReviewsPayload;
  'reviews:manager_stats': { stats: unknown; timestamp: string };
  'reviews:admin_stats': { stats: unknown; timestamp: string };

  // Stock
  'stock:alert': WsStockAlertEventPayload;
  'stock:movement': WsStockMovementPayload;
  'stock:update': WsStockUpdatePayload;
  'stock:outage': WsStockOutagePayload;
  'stock:alerts': { alerts: unknown; timestamp: Date };
  'stock:stats': { stats: unknown; timestamp: Date };
  'stock:alert_resolved': { alert: unknown; timestamp: Date };

  // Users
  'users:profile': WsUserProfilePayload;
  'users:statistics': WsUserStatisticsPayload;
  'users:profileUpdated': { userId: string; updatedAt: Date };
  'users:passwordChanged': { userId: string; timestamp: Date };
  'users:statusChangedByAdmin': {
    userId: string;
    isActive: boolean;
    reason?: string;
    changedBy: string;
  };
  'users:roleChanged': { userId: string; newRole: UserRole; changedBy: string };
  'users:deleted': { userId: string; deletedBy: string };
  'users:suspended': { userId: string; until: string; reason: string };
  'users:pong': { timestamp: Date };

  // gateway:connection_status (émis aux admins par BaseGateway)
  'gateway:connection_status': {
    socketId: string;
    userId: string | null;
    userRole: UserRole | null;
    isConnected: boolean;
    timestamp: Date;
    namespace: string;
  };
}