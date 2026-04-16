/**
 * Export de tous les hooks
 * Architecture: Hooks par domaine avec validation Zod intégrée
 */

// Auth hooks (avec validation Zod)
export { useAuth, usePermissions } from "./useAuth";

// Profile hooks (différenciés par rôle)
export { useProfile, useProfileAsUser, useProfileAsAdmin } from "./useProfile";

// Users hooks (Admin uniquement)
export { useUsers } from "./useUsers";

// Contacts hooks
export { useContacts, useContactForm } from "./useContacts";

// Company hooks
export { useCompany } from "./useCompany";

// Products hooks
export { useProducts } from "./useProducts";

// Reviews hooks
export { useReviews } from "./useReviews";

// Orders hooks
export { useOrders } from "./useOrders";

// Payments hooks
export { usePayments } from "./usePayments";

// Notifications hooks
export { useNotifications } from "./useNotifications";

// Analytics hooks
export { useAnalytics } from "./useAnalytics";

// WebSocket hooks (existant)
export { useWebSocket } from "./useWebSocket";
export { useOrdersWebSocket } from "./useOrdersWebSocket";
export { useProductsWebSocket } from "./useProductsWebSocket";
export { usePaymentsWebSocket } from "./usePaymentsWebSocket";
export { useAnalyticsWebSocket } from "./useAnalyticsWebSocket";
export { useWebhooksWebSocket } from "./useWebhooksWebSocket";
