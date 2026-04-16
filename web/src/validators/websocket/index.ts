/**
 * Export unifié pour tous les validators WebSocket
 * Fusionne les validators pour éviter les doublons
 */

// Analytics
export * from "./analytics.validator";

// Company
export * from "./company.validator";

// Orders
export * from "./orders.validator";

// Payments
export * from "./payments.validator";

// Products
export * from "./products.validator";

// Real-time Sales
export * from "./realtime-sales.validator";

// Reviews
export * from "./reviews.validator";

// Webhooks (fusionné ici pour éviter le doublon)
export * from "./webhooks.validator";
