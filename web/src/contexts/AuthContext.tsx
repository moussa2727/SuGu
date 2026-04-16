"use client";

import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  ReactNode,
} from "react";
import {
  AuthState,
  User,
  LoginCredentials,
  RegisterData,
  ForgotPasswordData,
  ResetPasswordData,
  ChangePasswordData,
  UpdateProfileData,
} from "@/src/types/auth.types";
import { authService } from "@/src/services/auth.service";

// Types pour les actions
type AuthAction =
  | { type: "AUTH_START" }
  | {
      type: "AUTH_SUCCESS";
      payload: { user: User; token: string; refreshToken: string };
    }
  | { type: "AUTH_FAILURE"; payload: string }
  | { type: "LOGOUT" }
  | { type: "CLEAR_ERROR" }
  | { type: "SET_USER"; payload: User }
  | { type: "UPDATE_PROFILE"; payload: Partial<User> };

// État initial
const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

// Reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case "AUTH_START":
      return {
        ...state,
        isLoading: true,
        error: null,
      };

    case "AUTH_SUCCESS":
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        refreshToken: action.payload.refreshToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };

    case "AUTH_FAILURE":
      return {
        ...state,
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };

    case "LOGOUT":
      return {
        ...state,
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };

    case "CLEAR_ERROR":
      return {
        ...state,
        error: null,
      };

    case "SET_USER":
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
      };

    case "UPDATE_PROFILE":
      return {
        ...state,
        user: state.user ? { ...state.user, ...action.payload } : null,
      };

    default:
      return state;
  }
};

// Context
interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: (allDevices?: boolean) => Promise<void>;
  forgotPassword: (data: ForgotPasswordData) => Promise<void>;
  resetPassword: (data: ResetPasswordData) => Promise<void>;
  changePassword: (data: ChangePasswordData) => Promise<void>;
  updateProfile: (data: UpdateProfileData) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  clearError: () => void;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Vérifier l'authentification au chargement
  useEffect(() => {
    const checkAuth = async () => {
      const { token } = authService.getTokens();

      if (token) {
        dispatch({ type: "AUTH_START" });

        try {
          const response = await authService.verifyToken();

          if (response.success && response.data?.valid) {
            const profileResponse = await authService.getProfile();

            if (profileResponse.success && profileResponse.data) {
              const { token: currentToken, refreshToken } =
                authService.getTokens();
              dispatch({
                type: "AUTH_SUCCESS",
                payload: {
                  user: profileResponse.data,
                  token: currentToken!,
                  refreshToken: refreshToken!,
                },
              });
            } else {
              dispatch({ type: "AUTH_FAILURE", payload: "Session invalide" });
              authService.clearTokens();
            }
          } else {
            dispatch({ type: "AUTH_FAILURE", payload: "Token invalide" });
            authService.clearTokens();
          }
        } catch {
          dispatch({ type: "AUTH_FAILURE", payload: "Erreur de vérification" });
          authService.clearTokens();
        }
      }
    };

    checkAuth();
  }, []);

  // Actions
  const login = async (credentials: LoginCredentials) => {
    dispatch({ type: "AUTH_START" });

    try {
      const response = await authService.login(credentials);

      if (response.success && response.data) {
        dispatch({
          type: "AUTH_SUCCESS",
          payload: {
            user: response.data.user,
            token: response.data.access_token,
            refreshToken: response.data.refresh_token || "",
          },
        });
      } else {
        dispatch({
          type: "AUTH_FAILURE",
          payload: response.error?.message || "Erreur de connexion",
        });
      }
    } catch {
      dispatch({ type: "AUTH_FAILURE", payload: "Erreur de connexion" });
    }
  };

  const register = async (data: RegisterData) => {
    dispatch({ type: "AUTH_START" });

    try {
      const response = await authService.register(data);

      if (response.success && response.data) {
        dispatch({
          type: "AUTH_SUCCESS",
          payload: {
            user: response.data.user,
            token: response.data.access_token,
            refreshToken: response.data.refresh_token || "",
          },
        });
      } else {
        dispatch({
          type: "AUTH_FAILURE",
          payload: response.error?.message || "Erreur d'inscription",
        });
      }
    } catch {
      dispatch({ type: "AUTH_FAILURE", payload: "Erreur d'inscription" });
    }
  };

  const logout = async (allDevices: boolean = false) => {
    try {
      await authService.logout(allDevices);
    } catch {
      console.error("Erreur lors de la déconnexion");
    } finally {
      dispatch({ type: "LOGOUT" });
    }
  };

  const forgotPassword = async (data: ForgotPasswordData) => {
    try {
      const response = await authService.forgotPassword(data);

      if (!response.success) {
        throw new Error(response.error?.message || "Erreur lors de la demande");
      }
    } catch (error) {
      dispatch({ type: "AUTH_FAILURE", payload: (error as Error).message });
      throw error;
    }
  };

  const resetPassword = async (data: ResetPasswordData) => {
    dispatch({ type: "AUTH_START" });

    try {
      const response = await authService.resetPassword(data);

      if (!response.success) {
        dispatch({
          type: "AUTH_FAILURE",
          payload:
            response.error?.message || "Erreur lors de la réinitialisation",
        });
        throw new Error(
          response.error?.message || "Erreur lors de la réinitialisation",
        );
      }

      dispatch({ type: "CLEAR_ERROR" });
    } catch (error) {
      dispatch({ type: "AUTH_FAILURE", payload: (error as Error).message });
      throw error;
    }
  };

  const changePassword = async (data: ChangePasswordData) => {
    dispatch({ type: "AUTH_START" });

    try {
      const response = await authService.changePassword(data);

      if (!response.success) {
        dispatch({
          type: "AUTH_FAILURE",
          payload:
            response.error?.message ||
            "Erreur lors du changement de mot de passe",
        });
        throw new Error(
          response.error?.message ||
            "Erreur lors du changement de mot de passe",
        );
      }

      dispatch({ type: "CLEAR_ERROR" });
    } catch (error) {
      dispatch({ type: "AUTH_FAILURE", payload: (error as Error).message });
      throw error;
    }
  };

  const updateProfile = async (data: UpdateProfileData) => {
    dispatch({ type: "AUTH_START" });

    try {
      const response = await authService.updateProfile(data);

      if (response.success && response.data) {
        dispatch({ type: "UPDATE_PROFILE", payload: response.data });
      } else {
        dispatch({
          type: "AUTH_FAILURE",
          payload: response.error?.message || "Erreur lors de la mise à jour",
        });
        throw new Error(
          response.error?.message || "Erreur lors de la mise à jour",
        );
      }

      dispatch({ type: "CLEAR_ERROR" });
    } catch (error) {
      dispatch({ type: "AUTH_FAILURE", payload: (error as Error).message });
      throw error;
    }
  };

  const uploadAvatar = async (file: File) => {
    dispatch({ type: "AUTH_START" });

    try {
      const response = await authService.uploadAvatar(file);

      if (response.success && response.data) {
        // Mettre à jour l'URL de l'avatar dans le profil
        dispatch({
          type: "UPDATE_PROFILE",
          payload: { avatarUrl: response.data.avatarUrl },
        });
      } else {
        dispatch({
          type: "AUTH_FAILURE",
          payload: response.error?.message || "Erreur lors de l'upload",
        });
        throw new Error(response.error?.message || "Erreur lors de l'upload");
      }

      dispatch({ type: "CLEAR_ERROR" });
    } catch (error) {
      dispatch({ type: "AUTH_FAILURE", payload: (error as Error).message });
      throw error;
    }
  };

  const clearError = () => {
    dispatch({ type: "CLEAR_ERROR" });
  };

  const refreshAuth = async () => {
    try {
      const response = await authService.refreshToken();

      if (response.success && response.data) {
        const currentTokens = authService.getTokens();
        if (state.user && currentTokens.token && currentTokens.refreshToken) {
          dispatch({
            type: "AUTH_SUCCESS",
            payload: {
              user: state.user,
              token: currentTokens.token,
              refreshToken: currentTokens.refreshToken,
            },
          });
        }
      } else {
        dispatch({ type: "LOGOUT" });
      }
    } catch {
      dispatch({ type: "LOGOUT" });
    }
  };

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
    updateProfile,
    uploadAvatar,
    clearError,
    refreshAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
