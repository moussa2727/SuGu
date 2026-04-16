// ==================== PAYMENT JOBS ====================

export interface PaymentJobData {
  type:
    | 'payment_intent'
    | 'confirmation'
    | 'webhook'
    | 'refund'
    | 'receipt'
    | 'invoice';
  userId?: string;
  paymentId?: string;
  amount?: number;
  description?: string;
  metadata?: Record<string, unknown>;
  webhookData?: Record<string, unknown>;
  invoiceData?: {
    invoiceId: string;
    emailTo: string;
    amount: number;
    description?: string;
    paymentId: string;
  };
}

// ==================== TRACKING JOBS ====================

export interface TrackingJobData {
  type: 'position_update' | 'batch_processing' | 'report' | 'notification';
  driverId?: string;
  position?: {
    latitude: number;
    longitude: number;
    timestamp: Date;
  };
  batchData?: Array<{
    id: string;
    position: { latitude: number; longitude: number };
  }>;
  reportType?: string;
  notificationData?: {
    userId: string;
    message: string;
  };
}

// ==================== GEOFENCING JOBS ====================

export interface GeofencingJobData {
  type: 'geofence_check' | 'route_optimization' | 'batch_processing' | 'report';
  driverId?: string;
  position?: {
    latitude: number;
    longitude: number;
  };
  routeData?: {
    start: { latitude: number; longitude: number };
    end: { latitude: number; longitude: number };
    waypoints?: Array<{ latitude: number; longitude: number }>;
  };
  batchData?: Array<{
    id: string;
    position: { latitude: number; longitude: number };
  }>;
  reportType?: string;
  metadata?: Record<string, unknown>;
}

// ==================== NOTIFICATIONS JOBS ====================

export interface ExtendedNotificationJobData {
  type: 'push' | 'sms' | 'bulk' | 'scheduled';
  userId?: string[];
  title: string;
  body: string;
  channels?: ('push' | 'sms' | 'email')[];
  priority?: 'high' | 'normal' | 'low';
  scheduledAt?: Date;
  metadata?: Record<string, unknown>;
  smsData?: {
    phoneNumber: string;
    countryCode?: string;
  };
  pushData?: {
    deviceToken?: string[];
    platform?: 'ios' | 'android';
  };
}

// ==================== ANALYTICS JOBS ====================

export interface AnalyticsJobData {
  type: 'dashboard' | 'metrics' | 'batch_processing' | 'report';
  userId?: string;
  reportType?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  metrics?: string[];
  filters?: Record<string, unknown>;
  dashboardType?: string;
}

// ==================== ROUTES JOBS ====================

export interface RoutesJobData {
  type: 'optimization' | 'eta_calculation' | 'batch_processing' | 'report';
  routeId?: string;
  optimizationData?: {
    start: { latitude: number; longitude: number };
    deliveries: Array<{
      id: string;
      position: { latitude: number; longitude: number };
      priority?: number;
    }>;
  };
  etaData?: {
    routeId: string;
    currentPosition: { latitude: number; longitude: number };
  };
  batchData?: Array<{
    id: string;
    data: Record<string, unknown>;
  }>;
  reportType?: string;
}

// ==================== STOCK JOBS ====================

export interface StockJobData {
  type: 'inventory_update' | 'alert' | 'report' | 'batch_update';
  productId?: string;
  quantity?: number;
  operation?: 'add' | 'remove' | 'set';
  alertData?: {
    productId: string;
    currentStock: number;
    threshold: number;
  };
  reportType?: string;
  batchData?: Array<{
    productId: string;
    quantity: number;
    operation: string;
  }>;
}

// ==================== REVIEWS JOBS ====================

export interface ReviewsJobData {
  type: 'moderation' | 'notification' | 'report' | 'batch_processing';
  reviewId?: string;
  moderationData?: {
    reviewId: string;
    content: string;
    rating: number;
  };
  notificationData?: {
    reviewId: string;
    userId: string;
    type: 'new_review' | 'review_response';
  };
  reportType?: string;
  batchData?: Array<{
    id: string;
    data: Record<string, unknown>;
  }>;
}
