/**
 * Export de tous les services
 * Architecture: Cookie-first auth, services par domaine
 */

// Auth service avec stratégie hybride Cookie + LocalStorage
export { authService } from "./auth.service";

// Users service (Admin uniquement)
export { usersService } from "./users.service";
