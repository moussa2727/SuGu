// ============================================================================
// WEBSOCKET TYPES — Central type definitions for all WS namespaces
// ============================================================================

import type { Socket } from 'socket.io-client';

// ─── Namespace identifiers ───────────────────────────────────────────────────

export type WsNamespace =
  | 'auth'
  | 'cart'
  | 'companies'
  | 'orders'
  | 'products'
  | 'stock'
  | 'reviews'
  | 'users'
  | 'analytics'
  | 'categories'
  | 'contacts'


// ─── Connection status ────────────────────────────────────────────────────────

export type WsConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface WsNamespaceState {
  status: WsConnectionStatus;
  error: string | null;
  lastConnectedAt: Date | null;
  reconnectAttempts: number;
}

// ─── Socket.IO transport options ──────────────────────────────────────────────

export type WsTransport = 'websocket' | 'polling';

export interface WsConnectionOptions {
  transports: WsTransport[];
  auth?: Record<string, string>;
  withCredentials: boolean;
  autoConnect: boolean;
  reconnection: boolean;
  reconnectionAttempts: number;
  reconnectionDelay: number;
  reconnectionDelayMax: number;
  timeout: number;
}

// ─── Namespace configuration ──────────────────────────────────────────────────

export interface WsNamespaceConfig {
  namespace: WsNamespace;
  path: string;
  transports: WsTransport[];
  usePolling: boolean;
  lazyConnect: boolean;
}

export const WS_NAMESPACE_CONFIGS: Record<WsNamespace, WsNamespaceConfig> = {
  auth: {
    namespace: 'auth',
    path: '/auth',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: false,
  },
  cart: {
    namespace: 'cart',
    path: '/cart',
    transports: ['websocket', 'polling'],
    usePolling: true,
    lazyConnect: false,
  },
  companies: {
    namespace: 'companies',
    path: '/companies',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: true,
  },
  orders: {
    namespace: 'orders',
    path: '/orders',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: false,
  },
  products: {
    namespace: 'products',
    path: '/products',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: false,
  },
  stock: {
    namespace: 'stock',
    path: '/stock',
    transports: ['websocket', 'polling'],
    usePolling: true,
    lazyConnect: true,
  },
  reviews: {
    namespace: 'reviews',
    path: '/reviews',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: true,
  },
  users: {
    namespace: 'users',
    path: '/users',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: false,
  },
  analytics: {
    namespace: 'analytics',
    path: '/analytics',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: true,
  },
  categories: {
    namespace: 'categories',
    path: '/categories',
    transports: ['websocket', 'polling'],
    usePolling: true,
    lazyConnect: false,
  },
  contacts: {
    namespace: 'contacts',
    path: '/contacts',
    transports: ['websocket'],
    usePolling: false,
    lazyConnect: true,
  },
} as const;

// ─── Auth Events ──────────────────────────────────────────────────────────────

export interface AuthWsEvents {
  'auth:ping': () => void;
  'auth:check-token': () => void;
  'auth:logout': () => void;
  'auth:pong': () => void;
}

// ─── Cart Events ──────────────────────────────────────────────────────────────

export interface CartWsEvents {
  ping: () => void;
  pong: () => void;
  'cart:updated': (data: { cart: unknown; userId: string; timestamp: Date }) => void;
  'cart:cleared': (data: { userId: string; itemCount: number; timestamp: Date }) => void;
  'cart:converted': (data: { cart: unknown; order: unknown; userId: string; timestamp: Date }) => void;
  'cart:item_unavailable': (data: { productId: string; userId: string; timestamp: Date }) => void;
  'cart:price_changed': (data: { productId: string; userId: string; timestamp: Date }) => void;
  'cart:stock_changed': (data: { productId: string; userId: string; timestamp: Date }) => void;
  'cart:expired': (data: { userId: string; timestamp: Date }) => void;
  'order:created': (data: { orderId: string; orderNumber: string; managerProfileId: string; timestamp: Date }) => void;
}

// ─── Company Events ───────────────────────────────────────────────────────────

export interface CompanyWsEvents {
  'companies:find_all': (query: unknown) => void;
  'companies:find_one': (id: string) => void;
  'companies:update': (payload: { id: string; dto: unknown }) => void;
  'companies:deactivate': (payload: { id: string; reason?: string }) => void;
  'companies:activate': (id: string) => void;
  'companies:find_my_company': () => void;
  ping: () => void;
  pong: () => void;
  'company:created': (data: { companyId: string; managerUserId: string; timestamp: Date }) => void;
  'company:updated': (data: { companyId: string; managerUserId: string; timestamp: Date }) => void;
  'company:deactivated': (data: { companyId: string; managerUserId: string; deactivatedBy: string; reason?: string; timestamp: Date }) => void;
  'company:reactivated': (data: { companyId: string; managerUserId: string; adminId: string; timestamp: Date }) => void;
  'company:deleted': (data: { companyId: string; timestamp: Date }) => void;
}

// ─── Orders Events ────────────────────────────────────────────────────────────

export interface OrdersWsEvents {
  'subscribe:order': (orderId: string) => void;
  'order:created': (order: unknown) => void;
  'order:status_changed': (data: { orderId: string; oldStatus: string; newStatus: string }) => void;
  'order:payment_updated': (data: { orderId: string; paymentStatus: string }) => void;
  'order:cancelled': (data: { orderId: string; reason?: string }) => void;
}

// ─── Products Events ──────────────────────────────────────────────────────────

export interface ProductsWsEvents {
  createProduct: (payload: { dto: unknown }) => void;
  updateProduct: (payload: { id: string; dto: unknown }) => void;
  removeProduct: (payload: { id: string }) => void;
  findAllProducts: (query: unknown) => void;
  findOneProduct: (payload: { id: string }) => void;
  ping: () => void;
  pong: () => void;
  'product:created': (data: unknown) => void;
  'product:updated': (data: unknown) => void;
  'product:deleted': (data: { productId: string; managerUserId: string; timestamp: Date }) => void;
  'product:activated': (data: unknown) => void;
  'product:deactivated': (data: unknown) => void;
  'product:price_changed': (data: { productId: string; oldPrice: number; newPrice: number; timestamp: Date }) => void;
  'product:stock_alert': (data: { productId: string; currentStock: number; threshold: number; timestamp: Date }) => void;
  'products:bulk_deactivated': (data: { managerUserId: string; productCount: number; timestamp: Date }) => void;
}

// ─── Stock Events ─────────────────────────────────────────────────────────────

export interface StockWsEvents {
  'stock:alert': (data: { alert: unknown; managerId: string; timestamp: Date }) => void;
  'stock:movement': (data: { movement: unknown; productId: string; managerId: string; timestamp: Date }) => void;
  'stock:update': (data: { productId: string; newStock: number; managerId: string; timestamp: Date }) => void;
  'stock:outage': (data: { productId: string; managerId: string; timestamp: Date }) => void;
}

// ─── Reviews Events ───────────────────────────────────────────────────────────

export interface ReviewsWsEvents {
  'review:created': (review: unknown) => void;
  'review:updated': (review: unknown) => void;
  'review:deleted': (data: { reviewId: string; productId: string }) => void;
  'rating:updated': (data: { productId: string; averageRating: number; reviewCount: number }) => void;
  'company:rating_updated': (data: { managerProfileId: string; averageRating: number; ratedProductCount: number }) => void;
}

// ─── Users Events ─────────────────────────────────────────────────────────────

export interface UsersWsEvents {
  ping: () => void;
  getProfile: () => void;
  updateProfile: (payload: { firstName?: string; lastName?: string; phone?: string }) => void;
  changePassword: (payload: { oldPassword: string; newPassword: string }) => void;
  getMySessions: () => void;
  revokeSession: (payload: { sessionId: string }) => void;
  getOnlineStatus: (payload: { userId: string }) => void;
  getAllUsers: (payload: { page: number; limit: number }) => void;
  getUserById: (payload: { id: string }) => void;
  updateUserStatus: (payload: { id: string; isActive: boolean; reason?: string }) => void;
  updateUserRole: (payload: { id: string; role: string; reason?: string }) => void;
  deleteUser: (payload: { id: string }) => void;
  getOnlineUsers: () => void;
  getUserStatistics: () => void;
  suspendUser: (payload: { id: string; until: string; reason: string }) => void;
  pong: () => void;
  userStatusChanged: (data: { userId: string; status: 'online' | 'offline'; timestamp: Date }) => void;
  userStatusChangedByAdmin: (data: { userId: string; isActive: boolean; reason?: string; changedBy: string }) => void;
  userRoleChanged: (data: { userId: string; newRole: string; changedBy: string }) => void;
  userDeleted: (data: { userId: string; deletedBy: string }) => void;
  profileUpdated: (data: { userId: string; updatedAt: Date }) => void;
  passwordChanged: (data: { userId: string }) => void;
  sessionRevoked: (data: { message: string }) => void;
  accountDeleted: (data: { message: string }) => void;
  userSuspended: (data: { userId: string; until: string; reason: string }) => void;
  realTimeSale: (data: unknown) => void;
  
}

// ─── Analytics Events ─────────────────────────────────────────────────────────

export interface AnalyticsWsEvents {
  // Outgoing (client → server)
  getDashboardStats: () => void;
  getSalesReport: (payload: { days?: number }) => void;
  getTopProducts: (payload: { limit?: number }) => void;
  getManagerStats: () => void;
  getManagerDashboard: (payload: { managerId: string; from?: string; to?: string }) => void;
  getManagerCommissions: (payload: { managerId?: string; period?: string }) => void;
  getCommissions: (payload: { managerId?: string; status?: string }) => void;
  getManagerDashboardComparison: (payload: { managerId: string; interval?: string; from?: string; to?: string }) => void;
  ping: () => void;
  
  // Incoming (server → client)
  pong: () => void;
  'dashboard:updated': (data: { data: unknown; managerId?: string; timestamp: Date }) => void;
  'commission:updated': (data: { data: unknown; managerId: string; timestamp: Date }) => void;
}

// ─── Categories Events ────────────────────────────────────────────────────────

export interface CategoriesWsEvents {
  // Outgoing (client → server)
  getCategories: () => void;
  getTree: () => void;
  createCategory: (payload: { dto: unknown }) => void;
  updateCategory: (payload: { id: string; updateDto: unknown }) => void;
  deleteCategory: (payload: { id: string }) => void;
  reorderCategories: (payload: { orders: { id: string; sortOrder: number }[] }) => void;
  subscribeToCategory: (payload: { categoryId: string }) => void;
  unsubscribeFromCategory: (payload: { categoryId: string }) => void;
  ping: () => void;
  
  // Incoming (server → client)
  pong: () => void;
  'categories:loaded': (data: { categories: unknown[]; timestamp: Date }) => void;
  'tree:loaded': (data: { tree: unknown[]; timestamp: Date }) => void;
  'category:created': (data: { category: unknown; timestamp: Date }) => void;
  'category:updated': (data: { category: unknown; timestamp: Date }) => void;
  'category:deleted': (data: { id: string; timestamp: Date }) => void;
  'tree:updated': (data: { tree: unknown[]; timestamp: Date }) => void;
  'tree:mutated': (data: { tree: unknown[]; mutation: string; timestamp: Date }) => void;
  'admin:category:created': (data: { category: unknown; createdBy?: string; timestamp: Date }) => void;
  'admin:category:updated': (data: { category: unknown; updatedBy?: string; timestamp: Date }) => void;
  'admin:category:deleted': (data: { id: string; deletedBy?: string; timestamp: Date }) => void;
  'admin:tree:updated': (data: { tree: unknown[]; timestamp: Date }) => void;
  'admin:tree:reordered': (data: { tree: unknown[]; userId?: string; timestamp: Date }) => void;
  'admin:tree:mutated': (data: { tree: unknown[]; mutation: string; userId?: string; timestamp: Date }) => void;
  'users:connected': (data: { publicCount: number; adminCount: number; timestamp: Date }) => void;
  'subscribed:category': (data: { categoryId: string }) => void;
  'unsubscribed:category': (data: { categoryId: string }) => void;
  error: (data: { message: string }) => void;
}

export interface ContactsWsEvents {
  // Outgoing (client → server)
  ping: () => void;
  'get-unread-count': () => void;
  'get-statistics': () => void;
  'subscribe-contacts': () => void;
  'unsubscribe-contacts': () => void;
  
  // Incoming (server → client)
  pong: () => void;
  connected: (data: { message: string; timestamp: Date; adminCount: number; user: { email: string; role: string } }) => void;
  'contact:created': (data: { contact: unknown; unreadCount: number; timestamp: Date }) => void;
  'contact:responded': (data: { contactId: string; contact: unknown; repliedToEmail: string; timestamp: Date }) => void;
  'contact:read': (data: { contactId: string; unreadCount: number; timestamp: Date }) => void;
  'contacts:all_read': (data: { count: number; timestamp: Date }) => void;
  'contact:deleted': (data: { contactId: string; permanent: boolean; unreadCount: number; timestamp: Date }) => void;
  'statistics:updated': (data: { statistics: {
    total: number;
    unread: number;
    responded: number;
    pending: number;
    responseRate: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
  }; timestamp: Date }) => void;
  'statistics:refresh-requested': (data: { timestamp: Date }) => void;
  'unread-count-update': (data: { count: number; timestamp: Date }) => void;
  subscribed: (data: { channel: string; timestamp: Date }) => void;
  unsubscribed: (data: { channel: string; timestamp: Date }) => void;
  error: (data: { message: string }) => void;
}

// ─── Manager map (namespace → typed socket) ───────────────────────────────────

export type WsEventMap = {
  auth: AuthWsEvents;
  cart: CartWsEvents;
  companies: CompanyWsEvents;
  orders: OrdersWsEvents;
  products: ProductsWsEvents;
  stock: StockWsEvents;
  reviews: ReviewsWsEvents;
  users: UsersWsEvents;
  analytics: AnalyticsWsEvents;
  categories: CategoriesWsEvents;
  contacts: ContactsWsEvents;
};

export type TypedSocket<N extends WsNamespace> = Socket<WsEventMap[N], WsEventMap[N]>;