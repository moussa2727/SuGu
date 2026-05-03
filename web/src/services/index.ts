/**
 * Export de tous les services
 * Architecture: Cookie-first auth, services par domaine
 */

// Auth service avec stratégie hybride Cookie + LocalStorage
export { authService } from './auth.service';

// Users service (Admin uniquement)
export { usersService } from './users.service';

// Products service
export { productsService } from './products.service';

// Orders service
export { ordersService } from './orders.service';

// Cart service
export { cartService } from './cart.service';

// Reviews service
export { reviewsService } from './reviews.service';

// Categories service
export { categoriesService } from './categories.service';

// Company service
export { companyService } from './company.service';

// Contacts service
export { contactsService } from './contacts.service';

// Analytics service
export { analyticsService } from './analytics.service';

// Stock service
export { stockService } from './stock.service';

// Tags service
export { tagsService } from './tags.service';

// Notifications service
export { notificationsService } from './notifications.service';

// Upload service
export { uploadService } from './upload.service';

// Queue service (Admin uniquement)
export { queueService } from './queue.service';

// Cache service (Admin uniquement)
export { cacheService } from './cache.service';

// RealTimeSales service (WebSocket)
export { realTimeSalesService } from './realTimeSales.service';
