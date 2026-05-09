// ============================================================================
// DOMAIN WS HOOKS — Typed hooks per gateway namespace
// ============================================================================

'use client';

import { useWsEvent, useWsEmit, useWsEmitWithAck, useWsSocket, useWsStatus } from './use-ws-core';
import type {
  CartWsEvents,
  CompanyWsEvents,
  OrdersWsEvents,
  ProductsWsEvents,
  StockWsEvents,
  ReviewsWsEvents,
  UsersWsEvents,
  AnalyticsWsEvents,
  CategoriesWsEvents,
  ContactsWsEvents,
} from '@/types/ws.types';

// ─── Auth ─────────────────────────────────────────────────────────────────────

export function useAuthWs() {
  const status = useWsStatus('auth');
  const checkToken = useWsEmitWithAck('auth', 'auth:check-token');
  const logout = useWsEmit('auth', 'auth:logout');

  return { status, checkToken, logout };
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

export function useCartWs() {
  const status = useWsStatus('cart');
  return { status };
}

export function useCartEvents(handlers: {
  onCartUpdated?: (data: Parameters<CartWsEvents['cart:updated']>[0]) => void;
  onCartCleared?: (data: Parameters<CartWsEvents['cart:cleared']>[0]) => void;
  onCartConverted?: (data: Parameters<CartWsEvents['cart:converted']>[0]) => void;
  onItemUnavailable?: (data: Parameters<CartWsEvents['cart:item_unavailable']>[0]) => void;
  onPriceChanged?: (data: Parameters<CartWsEvents['cart:price_changed']>[0]) => void;
  onStockChanged?: (data: Parameters<CartWsEvents['cart:stock_changed']>[0]) => void;
  onCartExpired?: (data: Parameters<CartWsEvents['cart:expired']>[0]) => void;
  onOrderCreated?: (data: Parameters<CartWsEvents['order:created']>[0]) => void;
}) {
  useWsEvent('cart', 'cart:updated', handlers.onCartUpdated ?? (() => {}));
  useWsEvent('cart', 'cart:cleared', handlers.onCartCleared ?? (() => {}));
  useWsEvent('cart', 'cart:converted', handlers.onCartConverted ?? (() => {}));
  useWsEvent('cart', 'cart:item_unavailable', handlers.onItemUnavailable ?? (() => {}));
  useWsEvent('cart', 'cart:price_changed', handlers.onPriceChanged ?? (() => {}));
  useWsEvent('cart', 'cart:stock_changed', handlers.onStockChanged ?? (() => {}));
  useWsEvent('cart', 'cart:expired', handlers.onCartExpired ?? (() => {}));
  useWsEvent('cart', 'order:created', handlers.onOrderCreated ?? (() => {}));
}

// ─── Companies ───────────────────────────────────────────────────────────────

export function useCompanyWs() {
  const status = useWsStatus('companies');
  const findMyCompany = useWsEmitWithAck('companies', 'companies:find_my_company');
  const findAll = useWsEmitWithAck('companies', 'companies:find_all');
  const findOne = useWsEmitWithAck('companies', 'companies:find_one');
  const update = useWsEmitWithAck('companies', 'companies:update');
  const deactivate = useWsEmitWithAck('companies', 'companies:deactivate');
  const activate = useWsEmitWithAck('companies', 'companies:activate');

  return {
    status,
    findMyCompany,
    findAll,
    findOne,
    update,
    deactivate,
    activate,
  };
}

export function useCompanyEvents(handlers: {
  onCreated?: (data: Parameters<CompanyWsEvents['company:created']>[0]) => void;
  onUpdated?: (data: Parameters<CompanyWsEvents['company:updated']>[0]) => void;
  onDeactivated?: (data: Parameters<CompanyWsEvents['company:deactivated']>[0]) => void;
  onReactivated?: (data: Parameters<CompanyWsEvents['company:reactivated']>[0]) => void;
  onDeleted?: (data: Parameters<CompanyWsEvents['company:deleted']>[0]) => void;
}) {
  useWsEvent('companies', 'company:created', handlers.onCreated ?? (() => {}));
  useWsEvent('companies', 'company:updated', handlers.onUpdated ?? (() => {}));
  useWsEvent('companies', 'company:deactivated', handlers.onDeactivated ?? (() => {}));
  useWsEvent('companies', 'company:reactivated', handlers.onReactivated ?? (() => {}));
  useWsEvent('companies', 'company:deleted', handlers.onDeleted ?? (() => {}));
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export function useOrdersWs() {
  const status = useWsStatus('orders');
  const subscribeToOrder = useWsEmit('orders', 'subscribe:order');

  return { status, subscribeToOrder };
}

export function useOrderEvents(handlers: {
  onCreated?: (order: unknown) => void;
  onStatusChanged?: (data: Parameters<OrdersWsEvents['order:status_changed']>[0]) => void;
  onPaymentUpdated?: (data: Parameters<OrdersWsEvents['order:payment_updated']>[0]) => void;
  onCancelled?: (data: Parameters<OrdersWsEvents['order:cancelled']>[0]) => void;
}) {
  useWsEvent('orders', 'order:created', handlers.onCreated ?? (() => {}));
  useWsEvent('orders', 'order:status_changed', handlers.onStatusChanged ?? (() => {}));
  useWsEvent('orders', 'order:payment_updated', handlers.onPaymentUpdated ?? (() => {}));
  useWsEvent('orders', 'order:cancelled', handlers.onCancelled ?? (() => {}));
}

// ─── Products ────────────────────────────────────────────────────────────────

export function useProductsWs() {
  const status = useWsStatus('products');
  const findAll = useWsEmitWithAck('products', 'findAllProducts');
  const findOne = useWsEmitWithAck('products', 'findOneProduct');
  const create = useWsEmitWithAck('products', 'createProduct');
  const update = useWsEmitWithAck('products', 'updateProduct');
  const remove = useWsEmitWithAck('products', 'removeProduct');

  return { status, findAll, findOne, create, update, remove };
}

export function useProductEvents(handlers: {
  onCreated?: (data: Parameters<ProductsWsEvents['product:created']>[0]) => void;
  onUpdated?: (data: Parameters<ProductsWsEvents['product:updated']>[0]) => void;
  onDeleted?: (data: Parameters<ProductsWsEvents['product:deleted']>[0]) => void;
  onActivated?: (data: Parameters<ProductsWsEvents['product:activated']>[0]) => void;
  onDeactivated?: (data: Parameters<ProductsWsEvents['product:deactivated']>[0]) => void;
  onPriceChanged?: (data: Parameters<ProductsWsEvents['product:price_changed']>[0]) => void;
  onStockAlert?: (data: Parameters<ProductsWsEvents['product:stock_alert']>[0]) => void;
  onBulkDeactivated?: (data: Parameters<ProductsWsEvents['products:bulk_deactivated']>[0]) => void;
}) {
  useWsEvent('products', 'product:created', handlers.onCreated ?? (() => {}));
  useWsEvent('products', 'product:updated', handlers.onUpdated ?? (() => {}));
  useWsEvent('products', 'product:deleted', handlers.onDeleted ?? (() => {}));
  useWsEvent('products', 'product:activated', handlers.onActivated ?? (() => {}));
  useWsEvent('products', 'product:deactivated', handlers.onDeactivated ?? (() => {}));
  useWsEvent('products', 'product:price_changed', handlers.onPriceChanged ?? (() => {}));
  useWsEvent('products', 'product:stock_alert', handlers.onStockAlert ?? (() => {}));
  useWsEvent('products', 'products:bulk_deactivated', handlers.onBulkDeactivated ?? (() => {}));
}

// ─── Stock ───────────────────────────────────────────────────────────────────

export function useStockWs() {
  const status = useWsStatus('stock');
  return { status };
}

export function useStockEvents(handlers: {
  onAlert?: (data: Parameters<StockWsEvents['stock:alert']>[0]) => void;
  onMovement?: (data: Parameters<StockWsEvents['stock:movement']>[0]) => void;
  onUpdate?: (data: Parameters<StockWsEvents['stock:update']>[0]) => void;
  onOutage?: (data: Parameters<StockWsEvents['stock:outage']>[0]) => void;
}) {
  useWsEvent('stock', 'stock:alert', handlers.onAlert ?? (() => {}));
  useWsEvent('stock', 'stock:movement', handlers.onMovement ?? (() => {}));
  useWsEvent('stock', 'stock:update', handlers.onUpdate ?? (() => {}));
  useWsEvent('stock', 'stock:outage', handlers.onOutage ?? (() => {}));
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

export function useReviewsWs() {
  const status = useWsStatus('reviews');
  return { status };
}

export function useReviewEvents(handlers: {
  onCreated?: (review: unknown) => void;
  onUpdated?: (review: unknown) => void;
  onDeleted?: (data: Parameters<ReviewsWsEvents['review:deleted']>[0]) => void;
  onRatingUpdated?: (data: Parameters<ReviewsWsEvents['rating:updated']>[0]) => void;
  onCompanyRatingUpdated?: (data: Parameters<ReviewsWsEvents['company:rating_updated']>[0]) => void;
}) {
  useWsEvent('reviews', 'review:created', handlers.onCreated ?? (() => {}));
  useWsEvent('reviews', 'review:updated', handlers.onUpdated ?? (() => {}));
  useWsEvent('reviews', 'review:deleted', handlers.onDeleted ?? (() => {}));
  useWsEvent('reviews', 'rating:updated', handlers.onRatingUpdated ?? (() => {}));
  useWsEvent('reviews', 'company:rating_updated', handlers.onCompanyRatingUpdated ?? (() => {}));
}

// ─── Users ───────────────────────────────────────────────────────────────────

export function useUsersWs() {
  const status = useWsStatus('users');
  const getProfile = useWsEmitWithAck('users', 'getProfile');
  const updateProfile = useWsEmitWithAck('users', 'updateProfile');
  const changePassword = useWsEmitWithAck('users', 'changePassword');
  const getMySessions = useWsEmitWithAck('users', 'getMySessions');
  const revokeSession = useWsEmitWithAck('users', 'revokeSession');
  const getOnlineStatus = useWsEmitWithAck('users', 'getOnlineStatus');
  const getAllUsers = useWsEmitWithAck('users', 'getAllUsers');
  const getUserById = useWsEmitWithAck('users', 'getUserById');
  const updateUserStatus = useWsEmitWithAck('users', 'updateUserStatus');
  const updateUserRole = useWsEmitWithAck('users', 'updateUserRole');
  const deleteUser = useWsEmitWithAck('users', 'deleteUser');
  const getOnlineUsers = useWsEmitWithAck('users', 'getOnlineUsers');
  const getUserStatistics = useWsEmitWithAck('users', 'getUserStatistics');
  const suspendUser = useWsEmitWithAck('users', 'suspendUser');

  return {
    status,
    getProfile,
    updateProfile,
    changePassword,
    getMySessions,
    revokeSession,
    getOnlineStatus,
    getAllUsers,
    getUserById,
    updateUserStatus,
    updateUserRole,
    deleteUser,
    getOnlineUsers,
    getUserStatistics,
    suspendUser,
  };
}

export function useUserEvents(handlers: {
  onStatusChanged?: (data: Parameters<UsersWsEvents['userStatusChanged']>[0]) => void;
  onStatusChangedByAdmin?: (data: Parameters<UsersWsEvents['userStatusChangedByAdmin']>[0]) => void;
  onRoleChanged?: (data: Parameters<UsersWsEvents['userRoleChanged']>[0]) => void;
  onDeleted?: (data: Parameters<UsersWsEvents['userDeleted']>[0]) => void;
  onProfileUpdated?: (data: Parameters<UsersWsEvents['profileUpdated']>[0]) => void;
  onPasswordChanged?: (data: Parameters<UsersWsEvents['passwordChanged']>[0]) => void;
  onSessionRevoked?: (data: Parameters<UsersWsEvents['sessionRevoked']>[0]) => void;
  onAccountDeleted?: (data: Parameters<UsersWsEvents['accountDeleted']>[0]) => void;
  onSuspended?: (data: Parameters<UsersWsEvents['userSuspended']>[0]) => void;
  onRealTimeSale?: (data: unknown) => void;
}) {
  useWsEvent('users', 'userStatusChanged', handlers.onStatusChanged ?? (() => {}));
  useWsEvent('users', 'userStatusChangedByAdmin', handlers.onStatusChangedByAdmin ?? (() => {}));
  useWsEvent('users', 'userRoleChanged', handlers.onRoleChanged ?? (() => {}));
  useWsEvent('users', 'userDeleted', handlers.onDeleted ?? (() => {}));
  useWsEvent('users', 'profileUpdated', handlers.onProfileUpdated ?? (() => {}));
  useWsEvent('users', 'passwordChanged', handlers.onPasswordChanged ?? (() => {}));
  useWsEvent('users', 'sessionRevoked', handlers.onSessionRevoked ?? (() => {}));
  useWsEvent('users', 'accountDeleted', handlers.onAccountDeleted ?? (() => {}));
  useWsEvent('users', 'userSuspended', handlers.onSuspended ?? (() => {}));
  useWsEvent('users', 'realTimeSale', handlers.onRealTimeSale ?? (() => {}));
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export function useAnalyticsWs() {
  const status = useWsStatus('analytics');
  const getDashboardStats = useWsEmitWithAck('analytics', 'getDashboardStats');
  const getSalesReport = useWsEmitWithAck('analytics', 'getSalesReport');
  const getTopProducts = useWsEmitWithAck('analytics', 'getTopProducts');
  const getManagerStats = useWsEmitWithAck('analytics', 'getManagerStats');
  const getManagerDashboard = useWsEmitWithAck('analytics', 'getManagerDashboard');
  const getManagerCommissions = useWsEmitWithAck('analytics', 'getManagerCommissions');
  const getCommissions = useWsEmitWithAck('analytics', 'getCommissions');
  const getManagerDashboardComparison = useWsEmitWithAck('analytics', 'getManagerDashboardComparison');

  return {
    status,
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getManagerStats,
    getManagerDashboard,
    getManagerCommissions,
    getCommissions,
    getManagerDashboardComparison,
  };
}

export function useAnalyticsEvents(handlers: {
  onDashboardUpdated?: (data: Parameters<AnalyticsWsEvents['dashboard:updated']>[0]) => void;
  onCommissionUpdated?: (data: Parameters<AnalyticsWsEvents['commission:updated']>[0]) => void;
}) {
  useWsEvent('analytics', 'dashboard:updated', handlers.onDashboardUpdated ?? (() => {}));
  useWsEvent('analytics', 'commission:updated', handlers.onCommissionUpdated ?? (() => {}));
}

// ─── Categories ───────────────────────────────────────────────────────────────

export function useCategoriesWs() {
  const status = useWsStatus('categories');
  const getCategories = useWsEmitWithAck('categories', 'getCategories');
  const getTree = useWsEmitWithAck('categories', 'getTree');
  const createCategory = useWsEmitWithAck('categories', 'createCategory');
  const updateCategory = useWsEmitWithAck('categories', 'updateCategory');
  const deleteCategory = useWsEmitWithAck('categories', 'deleteCategory');
  const reorderCategories = useWsEmitWithAck('categories', 'reorderCategories');
  const subscribeToCategory = useWsEmit('categories', 'subscribeToCategory');
  const unsubscribeFromCategory = useWsEmit('categories', 'unsubscribeFromCategory');

  return {
    status,
    getCategories,
    getTree,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    subscribeToCategory,
    unsubscribeFromCategory,
  };
}

export function useCategoryEvents(handlers: {
  onCategoriesLoaded?: (data: Parameters<CategoriesWsEvents['categories:loaded']>[0]) => void;
  onTreeLoaded?: (data: Parameters<CategoriesWsEvents['tree:loaded']>[0]) => void;
  onCategoryCreated?: (data: Parameters<CategoriesWsEvents['category:created']>[0]) => void;
  onCategoryUpdated?: (data: Parameters<CategoriesWsEvents['category:updated']>[0]) => void;
  onCategoryDeleted?: (data: Parameters<CategoriesWsEvents['category:deleted']>[0]) => void;
  onTreeUpdated?: (data: Parameters<CategoriesWsEvents['tree:updated']>[0]) => void;
  onTreeMutated?: (data: Parameters<CategoriesWsEvents['tree:mutated']>[0]) => void;
  onAdminCategoryCreated?: (data: Parameters<CategoriesWsEvents['admin:category:created']>[0]) => void;
  onAdminCategoryUpdated?: (data: Parameters<CategoriesWsEvents['admin:category:updated']>[0]) => void;
  onAdminCategoryDeleted?: (data: Parameters<CategoriesWsEvents['admin:category:deleted']>[0]) => void;
  onAdminTreeUpdated?: (data: Parameters<CategoriesWsEvents['admin:tree:updated']>[0]) => void;
  onAdminTreeReordered?: (data: Parameters<CategoriesWsEvents['admin:tree:reordered']>[0]) => void;
  onUsersConnected?: (data: Parameters<CategoriesWsEvents['users:connected']>[0]) => void;
  onSubscribed?: (data: Parameters<CategoriesWsEvents['subscribed:category']>[0]) => void;
  onUnsubscribed?: (data: Parameters<CategoriesWsEvents['unsubscribed:category']>[0]) => void;
  onError?: (data: Parameters<CategoriesWsEvents['error']>[0]) => void;
}) {
  useWsEvent('categories', 'categories:loaded', handlers.onCategoriesLoaded ?? (() => {}));
  useWsEvent('categories', 'tree:loaded', handlers.onTreeLoaded ?? (() => {}));
  useWsEvent('categories', 'category:created', handlers.onCategoryCreated ?? (() => {}));
  useWsEvent('categories', 'category:updated', handlers.onCategoryUpdated ?? (() => {}));
  useWsEvent('categories', 'category:deleted', handlers.onCategoryDeleted ?? (() => {}));
  useWsEvent('categories', 'tree:updated', handlers.onTreeUpdated ?? (() => {}));
  useWsEvent('categories', 'tree:mutated', handlers.onTreeMutated ?? (() => {}));
  useWsEvent('categories', 'admin:category:created', handlers.onAdminCategoryCreated ?? (() => {}));
  useWsEvent('categories', 'admin:category:updated', handlers.onAdminCategoryUpdated ?? (() => {}));
  useWsEvent('categories', 'admin:category:deleted', handlers.onAdminCategoryDeleted ?? (() => {}));
  useWsEvent('categories', 'admin:tree:updated', handlers.onAdminTreeUpdated ?? (() => {}));
  useWsEvent('categories', 'admin:tree:reordered', handlers.onAdminTreeReordered ?? (() => {}));
  useWsEvent('categories', 'users:connected', handlers.onUsersConnected ?? (() => {}));
  useWsEvent('categories', 'subscribed:category', handlers.onSubscribed ?? (() => {}));
  useWsEvent('categories', 'unsubscribed:category', handlers.onUnsubscribed ?? (() => {}));
  useWsEvent('categories', 'error', handlers.onError ?? (() => {}));
}

// ─── Contacts ─────────────────────────────────────────────────────────────────

export function useContactsWs() {
  const status = useWsStatus('contacts');
  const getUnreadCount = useWsEmit('contacts', 'get-unread-count');
  const getStatistics = useWsEmit('contacts', 'get-statistics');
  const subscribe = useWsEmit('contacts', 'subscribe-contacts');
  const unsubscribe = useWsEmit('contacts', 'unsubscribe-contacts');

  return { status, getUnreadCount, getStatistics, subscribe, unsubscribe };
}

export function useContactsEvents(handlers: {
  onContactCreated?: (data: Parameters<ContactsWsEvents['contact:created']>[0]) => void;
  onContactResponded?: (data: Parameters<ContactsWsEvents['contact:responded']>[0]) => void;
  onContactRead?: (data: Parameters<ContactsWsEvents['contact:read']>[0]) => void;
  onContactsAllRead?: (data: Parameters<ContactsWsEvents['contacts:all_read']>[0]) => void;
  onContactDeleted?: (data: Parameters<ContactsWsEvents['contact:deleted']>[0]) => void;
  onStatisticsUpdated?: (data: Parameters<ContactsWsEvents['statistics:updated']>[0]) => void;
  onUnreadCountUpdate?: (data: Parameters<ContactsWsEvents['unread-count-update']>[0]) => void;
  onConnected?: (data: Parameters<ContactsWsEvents['connected']>[0]) => void;
  onError?: (data: Parameters<ContactsWsEvents['error']>[0]) => void;
}) {
  useWsEvent('contacts', 'connected', handlers.onConnected ?? (() => {}));
  useWsEvent('contacts', 'contact:created', handlers.onContactCreated ?? (() => {}));
  useWsEvent('contacts', 'contact:responded', handlers.onContactResponded ?? (() => {}));
  useWsEvent('contacts', 'contact:read', handlers.onContactRead ?? (() => {}));
  useWsEvent('contacts', 'contacts:all_read', handlers.onContactsAllRead ?? (() => {}));
  useWsEvent('contacts', 'contact:deleted', handlers.onContactDeleted ?? (() => {}));
  useWsEvent('contacts', 'statistics:updated', handlers.onStatisticsUpdated ?? (() => {}));
  useWsEvent('contacts', 'unread-count-update', handlers.onUnreadCountUpdate ?? (() => {}));
  useWsEvent('contacts', 'error', handlers.onError ?? (() => {}));
}