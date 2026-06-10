// providers/WsProvider.tsx
// ============================================================================
// Initialisation WebSocket + routage centralisé des événements → stores Zustand
// ============================================================================
"use client";

import { useEffect, useRef } from "react";
import { useWsEvent } from "@/src/hooks/useWs";
import { useAnalyticsStore } from "@/src/stores/analytics.store";
import { useAuthStore } from "@/src/stores/auth.store";
import { useCartStore } from "@/src/stores/cart.store";
import { useCategoryStore } from "@/src/stores/category.store";
import { useCompanyStore } from "@/src/stores/company.store";
import { useContactStore } from "@/src/stores/contact.store";
import { useFavoritesStore } from "@/src/stores/favorites.store";
import { useOrderStore } from "@/src/stores/order.store";
import { useProductStore } from "@/src/stores/product.store";
import { useReviewStore } from "@/src/stores/review.store";
import { useStockStore } from "@/src/stores/stock.store";
import { useUserStore } from "@/src/stores/user.store";
import { useWsStore } from "@/src/stores/ws.store";
import type {
  WsFavoriteAddedPayload,
  WsFavoriteRemovedPayload,
  WsFavoriteSyncedPayload,
  WsFavoriteMergedPayload,
  WsReviewCreatedPayload,
  WsReviewDeletedPayload,
  WsRatingUpdatedPayload,
  WsCompanyRatingUpdatedPayload,
  WsMyReviewsPayload,
  WsReviewModeratedPayload,
  WsCartUpdatedPayload,
  WsCartClearedPayload,
  WsCartConvertedPayload,
  WsOrderStatusChangedPayload,
  WsOrderPaymentUpdatedPayload,
  WsOrderCancelledPayload,
  WsProductEventPayload,
  WsProductPriceChangedPayload,
  WsProductStockAlertPayload,
  WsStockAlertEventPayload,
  WsDashboardUpdatedPayload,
  WsCommissionUpdatedPayload,
  WsContactCreatedPayload,
  WsContactReadPayload,
  WsCompanyUpdatedPayload,
  WsCompanyDeactivatedPayload,
  WsCompanyReactivatedPayload,
} from "@/src/types/ws.types";
import { User } from "@/src/types/auth";

function currentUserId(): string | undefined {
  return useAuthStore.getState().user?.id;
}

function isAdmin(): boolean {
  return useAuthStore.getState().user?.role === "ADMIN";
}

function isManagerOrAdmin(): boolean {
  const role = useAuthStore.getState().user?.role;
  return role === "ADMIN" || role === "MANAGER";
}

function matchesUser(userId: string): boolean {
  return currentUserId() === userId;
}

// ── Favoris ───────────────────────────────────────────────────────────────────
function useFavoritesWsListeners() {
  useWsEvent(
    "/favorites",
    "favorite:added",
    (p: WsFavoriteAddedPayload) => {
      useFavoritesStore
        .getState()
        .handleFavoriteAdded(p.productId, p.product, p.count);
    },
    [],
  );

  useWsEvent(
    "/favorites",
    "favorite:removed",
    (p: WsFavoriteRemovedPayload) => {
      useFavoritesStore.getState().handleFavoriteRemoved(p.productId, p.count);
    },
    [],
  );

  useWsEvent(
    "/favorites",
    "favorite:synced",
    (p: WsFavoriteSyncedPayload) => {
      useFavoritesStore
        .getState()
        .handleFavoriteSynced(p.total, p.oldCount, p.newCount);
    },
    [],
  );

  useWsEvent(
    "/favorites",
    "favorite:merged",
    (p: WsFavoriteMergedPayload) => {
      useFavoritesStore
        .getState()
        .handleFavoriteSynced(p.total, p.oldCount, p.newCount);
    },
    [],
  );
}

// ── Reviews ─────────────────────────────────────────────────────────────────
function useReviewsWsListeners() {
  useWsEvent(
    "/reviews",
    "review:created",
    (p: WsReviewCreatedPayload) => {
      useReviewStore.getState().handleReviewCreated(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "review:updated",
    (p: WsReviewCreatedPayload) => {
      useReviewStore.getState().handleReviewUpdated(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "review:deleted",
    (p: WsReviewDeletedPayload) => {
      useReviewStore.getState().handleReviewDeleted(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "rating:updated",
    (p: WsRatingUpdatedPayload) => {
      useReviewStore.getState().handleRatingUpdated(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "company:rating_updated",
    (p: WsCompanyRatingUpdatedPayload) => {
      useReviewStore.getState().handleCompanyRatingUpdated(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "review:moderated",
    (p: WsReviewModeratedPayload) => {
      useReviewStore.getState().handleReviewModerated(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "reviews:my_reviews",
    (p: WsMyReviewsPayload) => {
      useReviewStore.getState().handleMyReviewsFromWs(p);
    },
    [],
  );

  useWsEvent(
    "/reviews",
    "reviews:product_reviews",
    (payload) => {
      const subId = useReviewStore.getState().subscribedProductId;
      if (subId && payload.productId === subId) {
        useReviewStore.getState().applyReviewListFromWs(payload.reviews);
      }
    },
    [],
  );
}

// ── Panier (+ événements commande relayés sur /cart) ─────────────────────────
function useCartWsListeners() {
  const onCartUser = (userId: string, fn: () => void) => {
    if (matchesUser(userId)) fn();
  };

  useWsEvent(
    "/cart",
    "cart:updated",
    (p: WsCartUpdatedPayload) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartUpdated(p));
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:cleared",
    (p: WsCartClearedPayload) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartCleared(p));
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:converted",
    (p: WsCartConvertedPayload) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartRefresh());
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:item_unavailable",
    (p) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartRefresh());
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:price_changed",
    (p) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartRefresh());
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:stock_changed",
    (p) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartRefresh());
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:expired",
    (p) => {
      onCartUser(p.userId, () => useCartStore.getState().handleCartCleared(p));
    },
    [],
  );

  useWsEvent(
    "/cart",
    "cart:needs_refresh",
    () => {
      if (currentUserId()) useCartStore.getState().handleCartRefresh();
    },
    [],
  );

  useWsEvent(
    "/cart",
    "order:created",
    () => {
      if (currentUserId()) {
        useCartStore.getState().handleCartRefresh();
        useOrderStore.getState().handleOrdersRefresh();
      }
    },
    [],
  );

  useWsEvent(
    "/cart",
    "order:status_changed",
    (p: WsOrderStatusChangedPayload) => {
      useOrderStore.getState().handleOrderEvent(p.orderId);
    },
    [],
  );

  useWsEvent(
    "/cart",
    "order:payment_updated",
    (p: WsOrderPaymentUpdatedPayload) => {
      useOrderStore.getState().handleOrderEvent(p.orderId);
    },
    [],
  );

  useWsEvent(
    "/cart",
    "order:cancelled",
    (p: WsOrderCancelledPayload) => {
      useOrderStore.getState().handleOrderEvent(p.orderId);
    },
    [],
  );
}

// ── Commandes ───────────────────────────────────────────────────────────────
function useOrdersWsListeners() {
  useWsEvent(
    "/orders",
    "order:created",
    () => {
      useOrderStore.getState().handleOrdersRefresh();
    },
    [],
  );

  useWsEvent(
    "/orders",
    "order:status_changed",
    (p: WsOrderStatusChangedPayload) => {
      useOrderStore.getState().handleOrderEvent(p.orderId);
    },
    [],
  );

  useWsEvent(
    "/orders",
    "order:payment_updated",
    (p: WsOrderPaymentUpdatedPayload) => {
      useOrderStore.getState().handleOrderEvent(p.orderId);
    },
    [],
  );

  useWsEvent(
    "/orders",
    "order:cancelled",
    (p: WsOrderCancelledPayload) => {
      useOrderStore.getState().handleOrderEvent(p.orderId);
    },
    [],
  );

  useWsEvent(
    "/orders",
    "orders:my_orders",
    () => {
      useOrderStore.getState().handleOrdersRefresh();
    },
    [],
  );

  useWsEvent(
    "/orders",
    "orders:manager_orders",
    () => {
      if (isManagerOrAdmin()) useOrderStore.getState().handleOrdersRefresh();
    },
    [],
  );

  useWsEvent(
    "/orders",
    "orders:recent",
    () => {
      useOrderStore.getState().handleOrdersRefresh();
    },
    [],
  );
}

// ── Produits ──────────────────────────────────────────────────────────────────
function useProductsWsListeners() {
  useWsEvent(
    "/products",
    "product:created",
    () => {
      useProductStore.getState().handleProductWsEvent();
    },
    [],
  );

  useWsEvent(
    "/products",
    "product:updated",
    (p: WsProductEventPayload) => {
      useProductStore.getState().handleProductWsEvent(p.product.id);
    },
    [],
  );

  useWsEvent(
    "/products",
    "product:deleted",
    (p) => {
      useProductStore.getState().handleProductWsEvent(p.productId);
    },
    [],
  );

  useWsEvent(
    "/products",
    "product:activated",
    (p: WsProductEventPayload) => {
      useProductStore.getState().handleProductWsEvent(p.product.id);
    },
    [],
  );

  useWsEvent(
    "/products",
    "product:deactivated",
    (p: WsProductEventPayload) => {
      useProductStore.getState().handleProductWsEvent(p.product.id);
    },
    [],
  );

  useWsEvent(
    "/products",
    "product:price_changed",
    (p: WsProductPriceChangedPayload) => {
      useProductStore.getState().handleProductWsEvent(p.productId);
    },
    [],
  );

  useWsEvent(
    "/products",
    "product:stock_alert",
    (p: WsProductStockAlertPayload) => {
      useProductStore.getState().handleProductWsEvent(p.productId);
    },
    [],
  );

  useWsEvent(
    "/products",
    "products:bulk_deactivated",
    () => {
      useProductStore.getState().handleProductWsEvent();
    },
    [],
  );
}

// ── Stock ─────────────────────────────────────────────────────────────────────
function useStockWsListeners() {
  useWsEvent(
    "/stock",
    "stock:alert",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockAlertsRefresh();
    },
    [],
  );

  useWsEvent(
    "/stock",
    "stock:movement",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockMovementRefresh();
    },
    [],
  );

  useWsEvent(
    "/stock",
    "stock:update",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockMovementRefresh();
    },
    [],
  );

  useWsEvent(
    "/stock",
    "stock:outage",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockCriticalRefresh();
    },
    [],
  );

  useWsEvent(
    "/stock",
    "stock:alerts",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockAlertsRefresh();
    },
    [],
  );

  useWsEvent(
    "/stock",
    "stock:stats",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockAlertsRefresh();
    },
    [],
  );

  useWsEvent(
    "/stock",
    "stock:alert_resolved",
    () => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockAlertsRefresh();
    },
    [],
  );
}

// ── Catégories ────────────────────────────────────────────────────────────────
function useCategoriesWsListeners() {
  const refresh = () => {
    void useCategoryStore.getState().handleCategoryTreeRefresh();
  };

  useWsEvent("/categories", "tree:updated", refresh, []);
  useWsEvent("/categories", "category:created", refresh, []);
  useWsEvent("/categories", "category:updated", refresh, []);
  useWsEvent(
    "/categories",
    "category:deleted",
    (p) => {
      const st = useCategoryStore.getState();
      if (st.selectedCategory?.id === p.categoryId) {
        st.setSelectedCategory(null);
      }
      refresh();
    },
    [],
  );
}

// ── Entreprises (namespace privé) ─────────────────────────────────────────────
function useCompaniesWsListeners() {
  const onCompany = (companyId: string) => {
    useCompanyStore.getState().handleCompanyEvent(companyId);
  };

  useWsEvent(
    "/companies",
    "company:updated",
    (p: WsCompanyUpdatedPayload) => {
      onCompany(p.companyId);
    },
    [],
  );

  useWsEvent(
    "/companies",
    "company:deactivated",
    (p: WsCompanyDeactivatedPayload) => {
      const st = useCompanyStore.getState();
      if (st.selectedCompany?.id === p.companyId) {
        st.setSelectedCompany(null);
      }
      onCompany(p.companyId);
    },
    [],
  );

  useWsEvent(
    "/companies",
    "company:reactivated",
    (p: WsCompanyReactivatedPayload) => {
      onCompany(p.companyId);
    },
    [],
  );

  useWsEvent(
    "/companies",
    "company:deleted",
    (p) => {
      onCompany(p.companyId);
    },
    [],
  );
}

// ── Contacts (admin) ──────────────────────────────────────────────────────────
function useContactsWsListeners() {
  if (!isAdmin()) return;
  useWsEvent(
    "/contacts",
    "contact:created",
    (p: WsContactCreatedPayload) => {
      if (isAdmin())
        useContactStore.getState().handleContactCreated(p.unreadCount);
    },
    [],
  );

  useWsEvent(
    "/contacts",
    "contact:responded",
    () => {
      if (isAdmin()) useContactStore.getState().handleContactsRefresh();
    },
    [],
  );

  useWsEvent(
    "/contacts",
    "contact:read",
    (p: WsContactReadPayload) => {
      if (isAdmin())
        useContactStore.getState().handleContactRead(p.unreadCount);
    },
    [],
  );

  useWsEvent(
    "/contacts",
    "contacts:all_read",
    () => {
      if (isAdmin()) useContactStore.getState().handleContactsRefresh();
    },
    [],
  );

  useWsEvent(
    "/contacts",
    "contact:deleted",
    (p) => {
      if (!isAdmin()) return;
      const st = useContactStore.getState();
      if (st.selectedContact?.id === p.contactId) {
        st.setSelectedContact(null);
      }
      st.handleContactsRefresh();
    },
    [],
  );

  useWsEvent(
    "/contacts",
    "statistics:updated",
    () => {
      if (isAdmin())
        useContactStore.getState().handleContactStatisticsRefresh();
    },
    [],
  );

  useWsEvent(
    "/contacts",
    "unread-count-update",
    (count: number) => {
      if (isAdmin()) useContactStore.setState({ unreadCount: count });
    },
    [],
  );
}

// ── Utilisateurs (admin) ──────────────────────────────────────────────────────
function useUsersWsListeners() {
  useWsEvent(
    "/users",
    "users:profileUpdated",
    (p) => {
      useUserStore.getState().handleUserProfileRefresh(p.userId);
    },
    [],
  );

  useWsEvent(
    "/users",
    "users:roleChanged",
    () => {
      if (isAdmin()) useUserStore.getState().handleUsersListRefresh();
    },
    [],
  );

  useWsEvent(
    "/users",
    "users:suspended",
    () => {
      if (isAdmin()) useUserStore.getState().handleUsersListRefresh();
    },
    [],
  );

  useWsEvent(
    "/users",
    "users:statusChangedByAdmin",
    () => {
      if (isAdmin()) useUserStore.getState().handleUsersListRefresh();
    },
    [],
  );

  useWsEvent(
    "/users",
    "users:deleted",
    () => {
      if (isAdmin()) useUserStore.getState().handleUsersListRefresh();
    },
    [],
  );

  useWsEvent(
    "/users",
    "users:passwordChanged",
    (p) => {
      if (matchesUser(p.userId))
        useUserStore.getState().handleUserProfileRefresh(p.userId);
    },
    [],
  );
}

// ── Analytics (manager/admin) ─────────────────────────────────────────────────
function useAnalyticsWsListeners() {
  useWsEvent(
    "/analytics",
    "dashboard:updated",
    (_p: WsDashboardUpdatedPayload) => {
      if (isManagerOrAdmin())
        useAnalyticsStore.getState().handleDashboardRefresh();
    },
    [],
  );

  useWsEvent(
    "/analytics",
    "commission:updated",
    (p: WsCommissionUpdatedPayload) => {
      const user = useAuthStore.getState().user;
      if (user?.role === "ADMIN" || user?.managerProfileId === p.managerId) {
        useAnalyticsStore.getState().handleCommissionRefresh(p.managerId);
      }
    },
    [],
  );

  useWsEvent(
    "/analytics",
    "stock:alert",
    (_p: WsStockAlertEventPayload) => {
      if (isManagerOrAdmin())
        useStockStore.getState().handleStockAlertsRefresh();
    },
    [],
  );
}

/** Enregistre tous les listeners WS → stores (une fois par montage app) */
function useGlobalWsListeners() {
  useFavoritesWsListeners();
  useReviewsWsListeners();
  useCartWsListeners();
  useOrdersWsListeners();
  useProductsWsListeners();
  useStockWsListeners();
  useCategoriesWsListeners();
  useCompaniesWsListeners();
  useContactsWsListeners();
  useUsersWsListeners();
  useAnalyticsWsListeners();
}

export function WsProvider({ children }: { children: React.ReactNode }) {
  useGlobalWsListeners();

  const user = useAuthStore((s: { user: User | null }) => s.user);
  const isAuthenticated = useAuthStore(
    (s: { isAuthenticated: boolean }) => s.isAuthenticated,
  );
  const accessToken =
    useAuthStore((s: { accessToken: string | null }) => s.accessToken) ?? null;

  useEffect(() => {
    if (!isAuthenticated || !user || !accessToken) {
      return;
    }

    useWsStore
      .getState()
      .initialize(user.role as "CLIENT" | "MANAGER" | "ADMIN", accessToken);
  }, [isAuthenticated, user?.role, accessToken]);

  return <>{children}</>;
}
