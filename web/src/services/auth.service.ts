// services/auth.service.ts
// ============================================================================
// SOURCE DE VÉRITÉ : auth.controller.ts (backend)
// Chaque méthode documente explicitement :
//   - méthode HTTP + endpoint exact
//   - body/params attendus par le backend
//   - shape de retour exacte du controller
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
import type {
  LoginCredentials,
  LoginResponse,
  RegisterData,
  ChangePasswordData,
  ForgotPasswordData,
  ResetPasswordData,
  User,
} from "@/src/types/auth";

// ─── Types de retour exacts du backend ──────────────────────────────────────

// POST /auth/register → auth.service.register() retourne { message, user: {...} }
// Le frontend ne stocke que le user, le message est ignoré.
interface RegisterResponse {
  message: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: string;
    isActive: boolean;
  };
}

// POST /auth/refresh → controller retourne exactement :
// { message: 'Tokens rafraîchis', data: { refresh_token: string } }
// access_token est posé en cookie httpOnly (PAS dans le body).
// NOTE : si tu veux que le WS puisse lire le token, ajoute access_token
// dans ce retour côté backend (auth.controller.ts ligne 170).
export interface RefreshTokenResponse {
  refresh_token: string;
  access_token?: string;
  remember_me?: boolean;
  user?: User;
}

class AuthService {
  private static instance: AuthService;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // POST /auth/login
  // Guard: LocalAuthGuard (valide email+password)
  // Body: { email, password, remember_me? }  ← LoginDto
  // Retour: LoginResponse directement (pas de wrapper { data: ... })
  //   { access_token, refresh_token, token_type, expires_in, remember_me, user }
  // access_token ET refresh_token aussi posés en cookies httpOnly.
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    return apiClient.post<LoginResponse>("/auth/login", credentials);
  }

  // POST /auth/register
  // Public, pas de guard
  // Body: { firstName, lastName, email, password, phone }  ← RegisterDto / CreateUserDto
  // Retour: { message: string, user: { id, email, firstName, lastName, phone, role, isActive } }
  // ATTENTION : le frontend attend { user: User } dans auth.store mais le backend
  // retourne un user partiel (sans fullName, loginCount, etc.). On retourne RegisterResponse.
  async register(data: RegisterData): Promise<RegisterResponse> {
    return apiClient.post<RegisterResponse>("/auth/register", data);
  }

  // POST /auth/refresh
  // Guard: RefreshTokenGuard (valide le refresh_token depuis cookie ou body)
  // Body: { refresh_token? }  ← RefreshTokenDto (optionnel, le guard lit aussi req.cookies)
  // Retour: { access_token?, refresh_token?, remember_me?, user? }
  // access_token est idéalement aussi renvoyé dans le body pour que le JS
  // puisse initialiser le websocket et stocker le token mémoire.
  async refreshToken(): Promise<RefreshTokenResponse> {
    return apiClient.post<RefreshTokenResponse>("/auth/refresh", {});
  }

  // POST /auth/logout
  // Guard: JwtAuthGuard
  // Body: { refresh_token? }  ← LogoutDto (optionnel)
  // Le controller lit logoutDto.refresh_token et le passe à authService.logout().
  // Le refresh_token est un cookie httpOnly → JS ne peut pas le lire.
  // → On envoie un body vide : le backend utilisera le cookie httpOnly directement
  //   si LogoutDto.refresh_token est undefined (authService.logout gère les deux cas).
  // Retour: { message: 'Déconnexion réussie' }
  async logout(): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>("/auth/logout", {});
  }

  // POST /auth/forgot-password
  // Public
  // Body: { email }  ← ForgotPasswordDto
  // Retour: { message: string }
  async forgotPassword(data: ForgotPasswordData): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>("/auth/forgot-password", data);
  }

  // POST /auth/reset-password
  // Public
  // Body: { token, new_password }  ← ResetPasswordDto
  // Retour: { message: string }
  async resetPassword(data: ResetPasswordData): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>("/auth/reset-password", data);
  }

  // POST /auth/change-password
  // Guard: JwtAuthGuard
  // Body: { old_password, new_password }  ← ChangePasswordDto
  // ATTENTION : les clés backend sont old_password / new_password (snake_case),
  // conformes au type ChangePasswordData dans types/auth.ts.
  // Retour: { message: string }
  async changePassword(data: ChangePasswordData): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>("/auth/change-password", data);
  }

  // POST /auth/check-email  (géré par UsersController, pas AuthController)
  // Public
  // Body: { email }
  // Retour: { available: boolean }
  async checkEmailAvailability(email: string): Promise<boolean> {
    const response = await apiClient.post<{ available: boolean }>(
      "/auth/check-email",
      { email },
    );
    return response.available;
  }

  // POST /auth/check-phone  (géré par UsersController)
  // Public
  // Body: { phone }
  // Retour: { available: boolean }
  async checkPhoneAvailability(phone: string): Promise<boolean> {
    const response = await apiClient.post<{ available: boolean }>(
      "/auth/check-phone",
      { phone },
    );
    return response.available;
  }

  // POST /admin/auth/logout-all
  // Guard: JwtAuthGuard + RolesGuard(ADMIN)
  // Body: aucun
  // Retour: { message: string, sessionsTerminated: number }
  // NE PAS appeler depuis un composant CLIENT — guard côté useAuth.
  async logoutAll(): Promise<{ message: string; sessionsTerminated: number }> {
    return apiClient.post<{ message: string; sessionsTerminated: number }>(
      "/admin/auth/logout-all",
    );
  }
}

export const authService = AuthService.getInstance();
