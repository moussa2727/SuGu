// app-events.service.ts
/**
 * AppEventsService — UNIQUE singleton in-process event bus.
 *
 * Tous les événements métier (products, company, stock, orders,
 * reviews, categories, contacts, sales) passent exclusivement par ici.
 *
 * Les WebSocket gateways s'abonnent et forwardent vers Socket.IO.
 *
 * Ce service doit être fourni par AppEventsModule (@Global) et ne jamais
 * être fourni à nouveau dans un module feature.
 */
import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

// ============================================================================
// TYPES PARTAGÉS
// ============================================================================
// app-events.service.ts
// Remplacer l'interface Product existante

export interface Product {
  id: string;
  name: string;
  slug?: string;
  reference?: string | null;
  description?: string | null;
  price: number;
  discount?: number | null;
  discountPrice?: number | null;
  discountStart?: Date | null;
  discountEnd?: Date | null;
  photoUrl: string;
  photoPublicId?: string | null;
  photoMetadata?: any; // Accepte JsonValue de Prisma
  stockQuantity: number;
  lowStockThreshold: number;
  isOutOfStock: boolean;
  totalSold?: number;
  averageRating?: number;
  reviewCount?: number;
  isActive: boolean;
  isDeleted?: boolean;
  managerProfileId: string;
  categoryId?: string | null;
  categoryName?: string;
  managerName?: string;
  createdAt: Date;
  updatedAt: Date;
  hasLowStock?: boolean;
  status?: boolean; // Compatibilité
  stock?: number; // Compatibilité
}

export interface Order {
  id: string;
  orderNumber: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  clientId: string;
  managerProfileId: string;
  items: OrderItem[];
  createdAt: Date;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  managerProfileId: string;
  companyName: string;
  companySlug: string;
}

export interface Review {
  id: string;
  productId: string;
  rating: number;
  comment?: string;
  managerProfileId: string;
}

export interface Category {
  id: string;
  name: string;
  parentId?: string | null;
  [key: string]: any;
}

export interface StockAlert {
  productId: string;
  currentStock: number;
  threshold: number;
  productName: string;
}

export interface Contact {
  id: string;
  email: string;
  message: string;
  isRead: boolean;
  isResponded: boolean;
  createdAt: Date;
}

// ============================================================================
// ÉVÉNEMENTS PAR DOMAINE
// ============================================================================

// ─── Products events ────────────────────────────────────────────────────────
export type ProductsRealtimeEvent =
  | { type: 'product:created'; product: Product; triggeredBy: string }
  | { type: 'product:updated'; product: Product; triggeredBy: string }
  | { type: 'product:deleted'; productId: string; triggeredBy: string }
  | {
      type: 'product:status_changed';
      product: Product;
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
  | { type: 'stock:alert'; alert: StockAlert; triggeredBy: string }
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
      order: {
        id: string;
        orderNumber: string;
        totalAmount: number;
        orderStatus: string;
        paymentStatus: string;
        clientId: string;
        managerProfileId: string;
        createdAt: Date;
        items: Array<{
          productId: string;
          productName: string;
          quantity: number;
          unitPrice: number;
          subtotal: number;
          managerProfileId: string | null;
          companyName: string | null;
          companySlug: string | null;
        }>;
      };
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

// ─── Sales events (NOUVEAU - remplace RealTimeSalesService) ─────────────────
export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  managerProfileId: string;
  companyName: string;
  companySlug: string;
}

export type SalesRealtimeEvent =
  | {
      type: 'sale:new_order';
      orderId: string;
      orderNumber: string;
      items: SaleItem[];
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
      items: SaleItem[];
      totalAmount: number;
      triggeredBy: string;
    }
  | {
      type: 'sale:payment_confirmed';
      orderId: string;
      orderNumber: string;
      items: SaleItem[];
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

// app-events.service.ts - Modification des types Reviews

export type ReviewsRealtimeEvent =
  | {
      type: 'review:created';
      review: {
        id: string;
        userId: string;
        productId: string;
        rating: number;
        title: string | null;
        comment: string | null;
        isVerified: boolean;
        isVisible: boolean;
        likeCount: number;
        createdAt: Date;
        updatedAt: Date;
      };
      productId: string;
      managerProfileId: string;
      triggeredBy: string;
    }
  | {
      type: 'review:updated';
      review: {
        id: string;
        userId: string;
        productId: string;
        rating: number;
        title: string | null;
        comment: string | null;
        isVerified: boolean;
        isVisible: boolean;
        likeCount: number;
        createdAt: Date;
        updatedAt: Date;
      };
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

  // Méthodes d'émission (uniquement utilisées par les services métier)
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
}
