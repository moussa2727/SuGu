/**
 * Hook de gestion du profil utilisateur
 * Différenciation selon le rôle (USER vs ADMIN)
 * Utilisation des validators strictement calqués sur le backend
 */
import { useCallback, useState } from 'react';
import { authService } from '@/src/services/auth.service';
import { uploadService } from '@/src/services/upload.service';
import { useAuthStore } from '@/src/stores/authStore';
import { User } from '@/src/types/auth.types';
import { ApiResponse } from '@/src/types/auth.types';
import { UserResponseDto } from '@/src/types/users.types';
import {
  updateUserSchema,
  adminUpdateUserSchema,
} from '@/src/validators/users';
// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

import { ZodError } from 'zod';

// ============================================================================
// Types
// ============================================================================

interface ProfileUpdateData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

interface ProfileUpdateResult {
  user?: UserResponseDto;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

interface UseProfileReturn {
  isLoading: boolean;
  error: string | null;
  updateMyProfile: (data: ProfileUpdateData) => Promise<ProfileUpdateResult>;
  updateUserAsAdmin: (
    userId: string,
    data: ProfileUpdateData
  ) => Promise<ProfileUpdateResult>;
  uploadAvatar: (file: File) => Promise<{ avatarUrl?: string; error?: string }>;
  clearError: () => void;
}

function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

// ============================================================================
// Hook useProfile
// ============================================================================

export function useProfile(): UseProfileReturn {
  const store = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Mise à jour du profil personnel (utilisateur connecté)
  // Utilise updateUserSchema → correspond à UpdateUserDto du backend
  // -------------------------------------------------------------------------
  const updateMyProfile = useCallback(
    async (data: ProfileUpdateData): Promise<ProfileUpdateResult> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation avec le schéma UpdateUserSchema (pour users)
        const validationResult = updateUserSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de profil invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        // Déterminer quel endpoint utiliser selon le rôle
        const user = store.user;
        let response: ApiResponse<User>;

        if (user?.role === 'ADMIN') {
          // Les admins utilisent leur endpoint spécifique
          response = await authService.updateProfile(validationResult.data);
        } else {
          // Les users normaux utilisent l'endpoint standard
          response = await authService.updateProfile(validationResult.data);
        }

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du profil'
          );
          return { error: response.error?.message };
        }

        // Mettre à jour le store avec les nouvelles données
        if (response.data) {
          store.setUser(response.data);
        }

        // Convertir User en UserResponseDto pour le retour
        if (!response.data) {
          return { error: 'Aucune donnée utilisateur reçue' };
        }

        const userResponseDto: UserResponseDto = {
          id: response.data.id,
          firstName: response.data.firstName,
          lastName: response.data.lastName,
          fullName: response.data.fullName,
          email: response.data.email,
          phone: response.data.phone,
          role: response.data.role,
          isActive: response.data.isActive,
          canLogin: response.data.canLogin,
          isTemporarilyLoggedOut: response.data.isTemporarilyLoggedOut,
          logoutUntil: response.data.logoutUntil?.toISOString() ?? null,
          lastLogout: response.data.lastLogout?.toISOString() ?? null,
          lastLogin: response.data.lastLogin?.toISOString() ?? null,
          loginCount: response.data.loginCount,
          logoutCount: response.data.logoutCount ?? 0,
          createdAt: response.data.createdAt?.toISOString() ?? '',
          updatedAt: response.data.updatedAt?.toISOString() ?? '',
        };

        return { user: userResponseDto };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mise à jour d'un utilisateur par l'admin
  // Utilise adminUpdateUserSchema → correspond à AdminUpdateUserDto du backend
  // -------------------------------------------------------------------------
  const updateUserAsAdmin = useCallback(
    async (
      userId: string,
      data: ProfileUpdateData
    ): Promise<ProfileUpdateResult> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation avec le schéma AdminUpdateUserSchema
        const validationResult = adminUpdateUserSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de mise à jour invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        // Appel API via le service users
        const { usersService } = await import('../services/users.service');
        const response = await usersService.updateUser(
          userId,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        // Convertir UserResponseDto pour le retour (usersService retourne déjà UserResponseDto)
        return { user: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
  );

  // -------------------------------------------------------------------------
  // Upload d'avatar
  // -------------------------------------------------------------------------
  const uploadAvatar = useCallback(
    async (file: File): Promise<{ avatarUrl?: string; error?: string }> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation du fichier
        if (!file.type.startsWith('image/')) {
          return { error: 'Le fichier doit être une image' };
        }

        if (file.size > 5 * 1024 * 1024) {
          return { error: "L'image ne doit pas dépasser 5 Mo" };
        }

        const response = await uploadService.uploadProfilePicture(file);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'upload");
          return { error: response.error?.message };
        }

        // Mettre à jour l'avatar dans le store
        if (response.data?.url && store.user) {
          store.updateUser({ avatarUrl: response.data.url });
        }

        return { avatarUrl: response.data?.url };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  return {
    isLoading,
    error,
    updateMyProfile,
    updateUserAsAdmin,
    uploadAvatar,
    clearError,
  };
}

// ============================================================================
// Hook useProfileAsUser - Pour les utilisateurs normaux (CLIENT)
// ============================================================================

export function useProfileAsUser() {
  const { updateMyProfile, uploadAvatar, isLoading, error, clearError } =
    useProfile();
  const { user } = useAuthStore();

  const canEditEmail = false; // Les users normaux ne peuvent pas changer leur email
  const canEditPhone = true;
  const canChangePassword = true;

  return {
    user,
    updateProfile: updateMyProfile,
    uploadAvatar,
    isLoading,
    error,
    clearError,
    permissions: {
      canEditEmail,
      canEditPhone,
      canChangePassword,
    },
  };
}

// ============================================================================
// Hook useProfileAsAdmin - Pour les administrateurs
// ============================================================================

export function useProfileAsAdmin() {
  const {
    updateMyProfile,
    updateUserAsAdmin,
    uploadAvatar,
    isLoading,
    error,
    clearError,
  } = useProfile();
  const { user } = useAuthStore();

  return {
    user,
    updateMyProfile,
    updateAnyUser: updateUserAsAdmin,
    uploadAvatar,
    isLoading,
    error,
    clearError,
    permissions: {
      canEditEmail: true,
      canEditPhone: true,
      canChangePassword: true,
      canEditAnyUser: true,
    },
  };
}
