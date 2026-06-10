// app-events.service.ts
// ============================================================================
// APP EVENTS SERVICE - Version complète avec types Prisma natifs
// ============================================================================

import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import {
  Product,
  Order,
  OrderItem,
  Review,
  Category,
  ManagerProfile,
  Contact,
  User,
  StockMovement,
  Prisma,
} from '@prisma/client';

// ============================================================================
// TYPES AVEC RELATIONS - Basés sur les types Prisma
// ============================================================================

// Type pour Product avec toutes les relations utilisées dans l'application
export type ProductWithRelations = Product & {
  category?: Category | null;
  managerProfile?:
    | (ManagerProfile & {
        user?: Pick<
          User,
          'id' | 'email' | 'firstName' | 'lastName' | 'isActive'
        > | null;
      })
    | null;
  tags?: { tag: { id: string; name: string } }[];
  images?: {
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
  }[];
  _count?: { favorites?: number; cartItems?: number };
};

// Type pour Order avec toutes les relations utilisées
export type OrderWithRelations = Order & {
  client?: Pick<
    User,
    'id' | 'firstName' | 'lastName' | 'email' | 'phone'
  > | null;
  items?: (OrderItem & {
    product?: Pick<
      Product,
      'id' | 'name' | 'price' | 'managerProfileId'
    > | null;
  })[];
  history?: {
    id: string;
    status: string;
    description: string | null;
    changedBy: string;
    createdAt: Date;
  }[];
};

// Type pour Review avec ses relations
export type ReviewWithRelations = Review & {
  user?: Pick<User, 'firstName' | 'lastName'> | null;
  product?: Pick<Product, 'id' | 'name' | 'managerProfileId'> | null;
};

// Type pour StockAlert avec ses relations
export interface StockAlertPayload {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  message: string;
  createdAt: Date;
  isResolved: boolean;
}

// Type pour les items de vente
export interface SaleItemPayload {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  managerProfileId: string;
  companyName: string;
  companySlug: string;
}

// Type pour les favoris
export interface FavoriteProductPayload {
  id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice: number | null;
  photoUrl: string | null;
  stockQuantity: number;
  isOutOfStock: boolean;
}

// ============================================================================
// ÉVÉNEMENTS PAR DOMAINE
// ============================================================================

// ─── Products events ────────────────────────────────────────────────────────
export type ProductsRealtimeEvent =
  | {
      type: 'product:created';
      product: ProductWithRelations;
      triggeredBy: string;
    }
  | {
      type: 'product:updated';
      product: ProductWithRelations;
      triggeredBy: string;
    }
  | { type: 'product:deleted'; productId: string; triggeredBy: string }
  | {
      type: 'product:status_changed';
      product: ProductWithRelations;
      triggeredBy: string;
      newStatus: boolean;
    }
  | {
      type: 'product:price_changed';
      productId: string;
      oldPrice: number;
      newPrice: number;
      triggeredBy: string;
    }
  | {
      type: 'product:stock_alert';
      productId: string;
      currentStock: number;
      threshold: number;
      triggeredBy: string;
    }
  | {
      type: 'products:bulk_deactivated';
      triggeredBy: string;
      productCount: number;
    };

// ─── Company events ────────────────────────────────────────────────────────
export type CompanyRealtimeEvent =
  | { type: 'company:updated'; companyId: string; triggeredBy: string }
  | {
      type: 'company:deactivated';
      companyId: string;
      triggeredBy: string;
      deactivatedBy: string;
      reason?: string;
    }
  | {
      type: 'company:reactivated';
      companyId: string;
      triggeredBy: string;
      adminId: string;
    }
  | { type: 'company:deleted'; companyId: string; triggeredBy: string };

// ─── Stock events ──────────────────────────────────────────────────────────
export type StockRealtimeEvent =
  | { type: 'stock:alert'; alert: StockAlertPayload; triggeredBy: string }
  | {
      type: 'stock:movement';
      movement: { productId: string; quantity: number; type: 'in' | 'out' };
      productId: string;
      triggeredBy: string;
    }
  | {
      type: 'stock:update';
      productId: string;
      newStock: number;
      oldStock: number;
      triggeredBy: string;
    }
  | { type: 'stock:outage'; productId: string; triggeredBy: string };

// ─── Orders events ─────────────────────────────────────────────────────────
export type OrdersRealtimeEvent =
  | {
      type: 'order:created';
      order: OrderWithRelations;
      clientId: string;
      triggeredBy: string;
      orderNumber: string;
    }
  | {
      type: 'order:status_changed';
      orderId: string;
      orderNumber: string;
      oldStatus: string;
      newStatus: string;
      clientId: string;
      managerProfileId: string;
      triggeredBy: string;
    }
  | {
      type: 'order:payment_updated';
      orderId: string;
      orderNumber: string;
      paymentStatus: string;
      clientId: string;
      managerProfileId: string;
      triggeredBy: string;
    }
  | {
      type: 'order:cancelled';
      orderId: string;
      orderNumber: string;
      clientId: string;
      managerProfileId: string;
      reason?: string;
      triggeredBy: string;
    };

// ─── Sales events ──────────────────────────────────────────────────────────
export type SalesRealtimeEvent =
  | {
      type: 'sale:new_order';
      orderId: string;
      orderNumber: string;
      items: SaleItemPayload[];
      totalAmount: number;
      orderStatus: string;
      paymentStatus: string;
      createdAt: Date;
      triggeredBy: string;
    }
  | {
      type: 'sale:order_status_changed';
      orderId: string;
      orderNumber: string;
      oldStatus: string;
      newStatus: string;
      items: SaleItemPayload[];
      totalAmount: number;
      triggeredBy: string;
    }
  | {
      type: 'sale:payment_confirmed';
      orderId: string;
      orderNumber: string;
      items: SaleItemPayload[];
      totalAmount: number;
      triggeredBy: string;
    }
  | {
      type: 'sale:product_sold';
      productId: string;
      productName: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
      managerProfileId: string;
      companyName: string;
      orderId: string;
      orderNumber: string;
      triggeredBy: string;
    };

// ─── Reviews events ─────────────────────────────────────────────────────────
export type ReviewsRealtimeEvent =
  | {
      type: 'review:created';
      review: ReviewWithRelations;
      productId: string;
      managerProfileId: string;
      triggeredBy: string;
    }
  | {
      type: 'review:updated';
      review: ReviewWithRelations;
      productId: string;
      managerProfileId: string;
      triggeredBy: string;
    }
  | {
      type: 'review:deleted';
      reviewId: string;
      productId: string;
      managerProfileId: string;
      triggeredBy: string;
    }
  | {
      type: 'rating:updated';
      productId: string;
      ratingData: { averageRating: number; reviewCount: number };
      triggeredBy: string;
    }
  | {
      type: 'company:rating_updated';
      managerProfileId: string;
      ratingData: { averageRating: number; ratedProductCount: number };
      triggeredBy: string;
    };

// ─── Categories events ──────────────────────────────────────────────────────
export type CategoriesRealtimeEvent =
  | { type: 'category:created'; category: Category; triggeredBy: string }
  | { type: 'category:updated'; category: Category; triggeredBy: string }
  | { type: 'category:deleted'; categoryId: string; triggeredBy: string }
  | { type: 'tree:reordered'; tree: Category[]; triggeredBy: string };

// ─── Contacts events ────────────────────────────────────────────────────────
export type ContactsRealtimeEvent =
  | {
      type: 'contact:created';
      contact: Contact;
      unreadCount: number;
      triggeredBy: string;
    }
  | {
      type: 'contact:responded';
      contactId: string;
      contact: Contact;
      repliedToEmail: string;
      triggeredBy: string;
    }
  | {
      type: 'contact:read';
      contactId: string;
      unreadCount: number;
      triggeredBy: string;
    }
  | {
      type: 'contacts:all_read';
      count: number;
      triggeredBy: string;
    }
  | {
      type: 'contact:deleted';
      contactId: string;
      permanent: boolean;
      unreadCount: number;
      triggeredBy: string;
    }
  | {
      type: 'contacts:statistics_updated';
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
      triggeredBy: string;
    };

// ─── Favorites events ───────────────────────────────────────────────────────
export type FavoritesRealtimeEvent =
  | {
      type: 'favorite:added';
      userId?: string;
      sessionId?: string;
      productId: string;
      product: FavoriteProductPayload;
      count: number;
      triggeredBy?: string;
    }
  | {
      type: 'favorite:removed';
      userId?: string;
      sessionId?: string;
      productId: string;
      count: number;
      triggeredBy?: string;
    }
  | {
      type: 'favorite:synced';
      userId?: string;
      count: number;
      oldCount?: number;
      newCount?: number;
      triggeredBy?: string;
    }
  | {
      type: 'favorite:merged';
      userId?: string;
      count: number;
      oldCount?: number;
      newCount?: number;
      triggeredBy?: string;
    };

// ─── Analytics events ───────────────────────────────────────────────────────
export type AnalyticsRealtimeEvent =
  | {
      type: 'dashboard:updated';
      data: Partial<unknown>;
      managerId: string | null;
      triggeredBy: string;
      timestamp: Date;
    }
  | {
      type: 'commission:updated';
      data: unknown;
      managerId: string;
      triggeredBy: string;
      timestamp: Date;
    }
  | {
      type: 'stock:alert_triggered';
      data: {
        productId: string;
        currentStock: number;
        threshold: number;
        productName: string;
      };
      managerId: string;
      triggeredBy: string;
      timestamp: Date;
    };

// ============================================================================
// SERVICE PRINCIPAL
// ============================================================================

@Injectable()
export class AppEventsService {
  private readonly _products$ = new Subject<ProductsRealtimeEvent>();
  private readonly _company$ = new Subject<CompanyRealtimeEvent>();
  private readonly _stock$ = new Subject<StockRealtimeEvent>();
  private readonly _orders$ = new Subject<OrdersRealtimeEvent>();
  private readonly _sales$ = new Subject<SalesRealtimeEvent>();
  private readonly _reviews$ = new Subject<ReviewsRealtimeEvent>();
  private readonly _categories$ = new Subject<CategoriesRealtimeEvent>();
  private readonly _contacts$ = new Subject<ContactsRealtimeEvent>();
  private readonly _favorites$ = new Subject<FavoritesRealtimeEvent>();
  private readonly _analytics$ = new Subject<AnalyticsRealtimeEvent>();

  // Observables publics
  readonly products$: Observable<ProductsRealtimeEvent> =
    this._products$.asObservable();
  readonly company$: Observable<CompanyRealtimeEvent> =
    this._company$.asObservable();
  readonly stock$: Observable<StockRealtimeEvent> = this._stock$.asObservable();
  readonly orders$: Observable<OrdersRealtimeEvent> =
    this._orders$.asObservable();
  readonly sales$: Observable<SalesRealtimeEvent> = this._sales$.asObservable();
  readonly reviews$: Observable<ReviewsRealtimeEvent> =
    this._reviews$.asObservable();
  readonly categories$: Observable<CategoriesRealtimeEvent> =
    this._categories$.asObservable();
  readonly contacts$: Observable<ContactsRealtimeEvent> =
    this._contacts$.asObservable();
  readonly favorites$: Observable<FavoritesRealtimeEvent> =
    this._favorites$.asObservable();
  readonly analytics$: Observable<AnalyticsRealtimeEvent> =
    this._analytics$.asObservable();

  // ==========================================================================
  // MÉTHODES D'ÉMISSION
  // ==========================================================================

  emitProducts(event: ProductsRealtimeEvent): void {
    this._products$.next(event);
  }

  emitCompany(event: CompanyRealtimeEvent): void {
    this._company$.next(event);
  }

  emitStock(event: StockRealtimeEvent): void {
    this._stock$.next(event);
  }

  emitOrders(event: OrdersRealtimeEvent): void {
    this._orders$.next(event);
  }

  emitSales(event: SalesRealtimeEvent): void {
    this._sales$.next(event);
  }

  emitReviews(event: ReviewsRealtimeEvent): void {
    this._reviews$.next(event);
  }

  emitCategories(event: CategoriesRealtimeEvent): void {
    this._categories$.next(event);
  }

  emitContacts(event: ContactsRealtimeEvent): void {
    this._contacts$.next(event);
  }

  emitFavorites(event: FavoritesRealtimeEvent): void {
    this._favorites$.next(event);
  }

  emitAnalytics(event: AnalyticsRealtimeEvent): void {
    this._analytics$.next(event);
  }
}
