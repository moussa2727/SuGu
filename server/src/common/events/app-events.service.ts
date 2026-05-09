/**
 * AppEventsService — singleton in-process event bus.
 *
 * Products, company, stock, orders, reviews and categories mutations publish typed events
 * here; the WebSocket gateways subscribe and forward them to the appropriate Socket.IO rooms.
 *
 * This service must be provided by AppEventsModule (@Global) and must never
 * be provided again inside a feature module.
 */
import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';



// ─── Products events ────────────────────────────────────────────────────────────
export type ProductsRealtimeEvent =
  | { type: 'product:created'; product: unknown; managerUserId: string }
  | { type: 'product:updated'; product: unknown; managerUserId: string }
  | { type: 'product:deleted'; productId: string; managerUserId: string }
  | {
      type: 'product:status_changed';
      product: unknown;
      managerUserId: string;
      newStatus: boolean;
    }
  | {
      type: 'product:price_changed';
      productId: string;
      oldPrice: number;
      newPrice: number;
    }
  | {
      type: 'product:stock_alert';
      productId: string;
      currentStock: number;
      threshold: number;
      managerUserId: string;
    }
  | {
      type: 'products:bulk_deactivated';
      managerUserId: string;
      productCount: number;
    };

// ─── Company events ────────────────────────────────────────────────────────────
export type CompanyRealtimeEvent =
  | { type: 'company:updated'; companyId: string; managerUserId: string }
  | {
      type: 'company:deactivated';
      companyId: string;
      managerUserId: string;
      deactivatedBy: string;
      reason?: string;
    }
  | {
      type: 'company:reactivated';
      companyId: string;
      managerUserId: string;
      adminId: string;
    }
  | { type: 'company:deleted'; companyId: string };

// ─── Stock events ────────────────────────────────────────────────────────────
export type StockRealtimeEvent =
  | { type: 'stock:alert'; alert: unknown; managerId: string }
  | {
      type: 'stock:movement';
      movement: unknown;
      productId: string;
      managerId: string;
    }
  | {
      type: 'stock:update';
      productId: string;
      newStock: number;
      managerId: string;
    }
  | { type: 'stock:outage'; productId: string; managerId: string };

// ─── Orders events ────────────────────────────────────────────────────────────
export type OrdersRealtimeEvent =
  | {
      type: 'order:created';
      order: unknown;
      clientId: string;
      managerProfileId: string;
    }
  | {
      type: 'order:status_changed';
      orderId: string;
      oldStatus: string;
      newStatus: string;
      clientId: string;
      managerProfileId: string;
    }
  | {
      type: 'order:payment_updated';
      orderId: string;
      paymentStatus: string;
      clientId: string;
      managerProfileId: string;
    }
  | {
      type: 'order:cancelled';
      orderId: string;
      clientId: string;
      managerProfileId: string;
      reason?: string;
    };

// ─── Reviews events ───────────────────────────────────────────────────────────
export type ReviewsRealtimeEvent =
  | {
      type: 'review:created' | 'review:updated';
      review: unknown;
      productId: string;
      managerProfileId: string;
    }
  | {
      type: 'review:deleted';
      reviewId: string;
      productId: string;
      managerProfileId: string;
    }
  | {
      type: 'rating:updated';
      productId: string;
      ratingData: { averageRating: number; reviewCount: number };
    }
  | {
      type: 'company:rating_updated';
      managerProfileId: string;
      ratingData: { averageRating: number; ratedProductCount: number };
    };

// ─── Categories events ───────────────────────────────────────────────────────────
export type CategoriesRealtimeEvent =
  | { type: 'category:created'; category: unknown; userId: string }
  | { type: 'category:updated'; category: unknown; userId: string }
  | { type: 'category:deleted'; categoryId: string; userId: string }
  | { type: 'tree:reordered'; tree: unknown[]; userId: string };

  


  export type ContactsRealtimeEvent =
  | {
      type: 'contact:created';
      contact: unknown;
      unreadCount: number;
    }
  | {
      type: 'contact:responded';
      contactId: string;
      contact: unknown;
      repliedToEmail: string;
    }
  | {
      type: 'contact:read';
      contactId: string;
      unreadCount: number;
    }
  | {
      type: 'contacts:all_read';
      count: number;
    }
  | {
      type: 'contact:deleted';
      contactId: string;
      permanent: boolean;
      unreadCount: number;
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
    };


// ─── Service ──────────────────────────────────────────────────────────────────
@Injectable()
export class AppEventsService {
  private readonly _products$ = new Subject<ProductsRealtimeEvent>();
  private readonly _company$ = new Subject<CompanyRealtimeEvent>();
  private readonly _stock$ = new Subject<StockRealtimeEvent>();
  private readonly _orders$ = new Subject<OrdersRealtimeEvent>();
  private readonly _reviews$ = new Subject<ReviewsRealtimeEvent>();
  private readonly _categories$ = new Subject<CategoriesRealtimeEvent>();
  private readonly _contacts$ = new Subject<ContactsRealtimeEvent>();


  readonly products$: Observable<ProductsRealtimeEvent> =
    this._products$.asObservable();
  readonly company$: Observable<CompanyRealtimeEvent> =
    this._company$.asObservable();
  readonly stock$: Observable<StockRealtimeEvent> = this._stock$.asObservable();
  readonly orders$: Observable<OrdersRealtimeEvent> =
    this._orders$.asObservable();
  readonly reviews$: Observable<ReviewsRealtimeEvent> =
    this._reviews$.asObservable();
  readonly categories$: Observable<CategoriesRealtimeEvent> =
    this._categories$.asObservable();
  readonly contacts$: Observable<ContactsRealtimeEvent> =
    this._contacts$.asObservable();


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
