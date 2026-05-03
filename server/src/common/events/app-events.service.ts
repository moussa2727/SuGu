import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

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
  | { type: 'products:bulk_deactivated'; managerUserId: string; productCount: number };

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

export type CategoriesRealtimeEvent =
  | { type: 'category:created'; category: unknown; userId: string }
  | { type: 'category:updated'; category: unknown; userId: string }
  | { type: 'category:deleted'; categoryId: string; userId: string }
  | { type: 'tree:reordered'; tree: unknown[]; userId: string };

export type StockRealtimeEvent =
  | { type: 'stock:alert'; alert: unknown; managerId: string }
  | {
      type: 'stock:movement';
      movement: unknown;
      productId: string;
      managerId: string;
    }
  | { type: 'stock:update'; productId: string; newStock: number; managerId: string }
  | { type: 'stock:outage'; productId: string; managerId: string };

@Injectable()
export class AppEventsService {
  private readonly productsSubject = new Subject<ProductsRealtimeEvent>();
  private readonly reviewsSubject = new Subject<ReviewsRealtimeEvent>();
  private readonly companySubject = new Subject<CompanyRealtimeEvent>();
  private readonly categoriesSubject = new Subject<CategoriesRealtimeEvent>();
  private readonly stockSubject = new Subject<StockRealtimeEvent>();

  readonly products$: Observable<ProductsRealtimeEvent> =
    this.productsSubject.asObservable();
  readonly reviews$: Observable<ReviewsRealtimeEvent> =
    this.reviewsSubject.asObservable();
  readonly company$: Observable<CompanyRealtimeEvent> =
    this.companySubject.asObservable();
  readonly categories$: Observable<CategoriesRealtimeEvent> =
    this.categoriesSubject.asObservable();
  readonly stock$: Observable<StockRealtimeEvent> =
    this.stockSubject.asObservable();

  emitProducts(event: ProductsRealtimeEvent) {
    this.productsSubject.next(event);
  }
  emitReviews(event: ReviewsRealtimeEvent) {
    this.reviewsSubject.next(event);
  }
  emitCompany(event: CompanyRealtimeEvent) {
    this.companySubject.next(event);
  }
  emitCategories(event: CategoriesRealtimeEvent) {
    this.categoriesSubject.next(event);
  }
  emitStock(event: StockRealtimeEvent) {
    this.stockSubject.next(event);
  }
}

