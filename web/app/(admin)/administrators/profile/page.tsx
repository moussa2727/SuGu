"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  User,
  Mail,
  Phone,
  Camera,
  Save,
  Shield,
  AlertCircle,
  X,
} from "lucide-react";
import { Alert, AlertDescription } from "@/src/components/ui/alert";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useAuth } from "@/src/hooks/useAuth";
import { useUsers } from "@/src/hooks/useUsers";
import type { User as UserType } from "@/src/types/auth";
import { updateProfileSchema } from "@/validators/user.validator";
import type { UpdateProfileFormData } from "@/validators/user.validator";
import { toast } from "sonner";
import { z } from "zod";

// Types pour le formulaire
interface ProfileFormData extends UpdateProfileFormData {
  email?: string;
}

// Constantes
const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];
const ALLOWED_IMAGE_EXTENSIONS =
  "image/jpeg,image/jpg,image/png,image/gif,image/webp";

export default function ProfilePage() {
  // ==========================================================================
  // HOOKS
  // ==========================================================================
  const { user, updateUser, isLoading: authLoading } = useAuth();
  const {
    updateAdminProfile,
    isLoading: usersLoading,
    error: usersError,
    clearError,
  } = useUsers();

  // ==========================================================================
  // ÉTATS LOCAUX UNIQUEMENT POUR L'UI (pas de logique métier redondante)
  // ==========================================================================
  const [formData, setFormData] = useState<ProfileFormData>({});
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);

  // ==========================================================================
  // MÉTHODES UTILITAIRES (sans redondance avec les stores)
  // ==========================================================================

  /**
   * Synchronise le formulaire avec les données utilisateur
   */
  const syncFormWithUser = useCallback((userData: UserType | null) => {
    if (userData) {
      setFormData({
        firstName: userData.firstName || "",
        lastName: userData.lastName || "",
        phone: userData.phone || "",
        email: userData.email || "",
      });
      setPreviewAvatar(userData.avatarUrl || null);
    }
  }, []);

  /**
   * Détecte les champs modifiés par rapport à l'utilisateur original
   */
  const getChangedFields = useCallback((): {
    firstName?: string;
    lastName?: string;
    phone?: string;
    avatar?: File;
  } => {
    if (!user) return {};

    const changed: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      avatar?: File;
    } = {};

    if (formData.firstName && formData.firstName !== user.firstName) {
      changed.firstName = formData.firstName;
    }
    if (formData.lastName && formData.lastName !== user.lastName) {
      changed.lastName = formData.lastName;
    }
    if (formData.phone && formData.phone !== user.phone) {
      changed.phone = formData.phone;
    }
    if (selectedFile) {
      changed.avatar = selectedFile;
    }

    return changed;
  }, [user, formData, selectedFile]);

  /**
   * Valide le formulaire avec le schéma existant
   */
  const validateForm = useCallback((): boolean => {
    try {
      const dataToValidate: UpdateProfileFormData = {};

      if (formData.firstName) dataToValidate.firstName = formData.firstName;
      if (formData.lastName) dataToValidate.lastName = formData.lastName;
      if (formData.phone) dataToValidate.phone = formData.phone;

      updateProfileSchema.parse(dataToValidate);
      setFieldErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.issues.forEach((issue: z.ZodIssue) => {
          const path = issue.path[0] as string;
          if (path) {
            errors[path] = issue.message;
          }
        });
        setFieldErrors(errors);
      }
      return false;
    }
  }, [formData]);

  /**
   * Réinitialise le formulaire
   */
  const resetForm = useCallback(() => {
    syncFormWithUser(user);
    setSelectedFile(null);
    setFieldErrors({});
    setIsDirty(false);
    clearError();
  }, [user, syncFormWithUser, clearError]);

  // ==========================================================================
  // GESTIONNAIRES D'ÉVÉNEMENTS
  // ==========================================================================

  /**
   * Sauvegarde du profil
   * Délègue la logique métier au hook useUsers
   */
  const handleSaveProfile = async () => {
    if (!user) {
      toast.error("Utilisateur non authentifié");
      return;
    }

    if (!validateForm()) {
      toast.error("Veuillez corriger les erreurs dans le formulaire");
      return;
    }

    const changedFields = getChangedFields();
    if (Object.keys(changedFields).length === 0) {
      toast.info("Aucune modification à enregistrer");
      return;
    }

    try {
      const result = await updateAdminProfile(changedFields);

      if (result) {
        // Mise à jour du store auth avec les nouvelles données
        updateUser({
          ...user,
          firstName: result.firstName,
          lastName: result.lastName,
          phone: result.phone,
          avatarUrl: result.avatarUrl,
        });

        // Mise à jour du preview local avec l'URL retournée
        if (result.avatarUrl) {
          setPreviewAvatar(result.avatarUrl);
        }

        toast.success("Profil mis à jour avec succès");
        resetForm();
      } else {
        toast.error(usersError || "Erreur lors de la mise à jour du profil");
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour du profil:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la mise à jour du profil",
      );
    }
  };

  /**
   * Gestion du changement d'avatar
   */
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validation taille
    if (file.size > MAX_AVATAR_SIZE) {
      toast.error("L'image ne doit pas dépasser 5MB");
      return;
    }

    // Validation type MIME
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error(
        "Format d'image non supporté. Utilisez JPG, PNG, GIF ou WEBP",
      );
      return;
    }

    setSelectedFile(file);
    setIsDirty(true);

    // Prévisualisation locale immédiate
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewAvatar(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  /**
   * Suppression de l'avatar sélectionné (annule le changement)
   */
  const handleClearSelectedAvatar = () => {
    setSelectedFile(null);
    setPreviewAvatar(user?.avatarUrl || null);
    setIsDirty(true);
  };

  /**
   * Gestion des changements de champs texte
   */
  const handleInputChange = (field: keyof ProfileFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    // Efface l'erreur du champ si elle existe
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  // ==========================================================================
  // EFFETS
  // ==========================================================================

  // Synchronisation initiale et réaction aux changements utilisateur
  useEffect(() => {
    syncFormWithUser(user);
  }, [user, syncFormWithUser]);

  // ==========================================================================
  // RENDU
  // ==========================================================================

  const isLoading = authLoading || usersLoading;
  const initials = useMemo(() => {
    return `${formData.firstName?.charAt(0) || "U"}${formData.lastName?.charAt(0) || ""}`.toUpperCase();
  }, [formData.firstName, formData.lastName]);

  const isAdmin = user?.role === "ADMIN";
  const hasAvatarPreview = previewAvatar !== null;
  const hasSelectedFile = selectedFile !== null;

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-4 md:space-y-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold bg-linear-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
              Mon Profil
            </h1>
            <p className="text-gray-500 mt-1 text-sm md:text-base">
              Gérez vos informations personnelles
            </p>
          </div>
          {isAdmin && (
            <Badge variant="info" size="lg" className="w-fit">
              <Shield className="h-3 w-3 md:h-4 md:w-4 mr-1" />
              Administrateur
            </Badge>
          )}
        </div>

        {/* ERREURS GLOBALES (depuis le store) */}
        {usersError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{usersError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-4 md:space-y-6">
          {/* PHOTO DE PROFIL */}
          <Card className="overflow-hidden">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-lg">Photo de profil</CardTitle>
              <CardDescription>
                Cliquez sur l'icône appareil photo pour choisir une image
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4">
              <div className="relative group">
                <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden bg-linear-to-br from-blue-500 to-purple-600 shadow-lg transition-all duration-300 group-hover:scale-105">
                  {hasAvatarPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewAvatar}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white text-4xl md:text-5xl font-bold">
                      {initials}
                    </div>
                  )}
                </div>

                <label
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 p-2 bg-blue-600 rounded-full text-white cursor-pointer shadow-lg transition-all duration-300 hover:bg-blue-700 hover:scale-110 active:scale-95"
                >
                  <Camera className="h-4 w-4 md:h-5 md:w-5" />
                  <input
                    id="avatar-upload"
                    type="file"
                    accept={ALLOWED_IMAGE_EXTENSIONS}
                    className="hidden"
                    onChange={handleImageChange}
                    disabled={isLoading}
                  />
                </label>
              </div>

              <p className="text-xs text-gray-500 text-center">
                Formats supportés: JPG, PNG, GIF, WEBP
                <br />
                Taille max: 5MB
              </p>

              {hasSelectedFile && (
                <Alert variant="info" className="text-xs">
                  <AlertCircle className="h-3 w-3" />
                  <AlertDescription className="flex items-center justify-between">
                    <span>
                      Nouvelle photo sélectionnée — cliquez sur "Enregistrer"
                      pour l'appliquer
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={handleClearSelectedAvatar}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* INFORMATIONS PERSONNELLES */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <User className="h-5 w-5 text-blue-600" />
                Informations personnelles
              </CardTitle>
              <CardDescription>
                Mettez à jour vos informations de base
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">Prénom</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName || ""}
                    onChange={(e) =>
                      handleInputChange("firstName", e.target.value)
                    }
                    placeholder="Votre prénom"
                    startIcon={<User className="h-4 w-4" />}
                    error={!!fieldErrors.firstName}
                    helperText={fieldErrors.firstName}
                    required
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <Label htmlFor="lastName">Nom</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName || ""}
                    onChange={(e) =>
                      handleInputChange("lastName", e.target.value)
                    }
                    placeholder="Votre nom"
                    startIcon={<User className="h-4 w-4" />}
                    error={!!fieldErrors.lastName}
                    helperText={fieldErrors.lastName}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email || ""}
                  disabled
                  startIcon={<Mail className="h-4 w-4" />}
                  className="bg-gray-50 cursor-not-allowed"
                  helperText="L'email ne peut pas être modifié"
                />
              </div>

              <div>
                <Label htmlFor="phone">Téléphone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone || ""}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="+33 6 12 34 56 78"
                  startIcon={<Phone className="h-4 w-4" />}
                  error={!!fieldErrors.phone}
                  helperText={fieldErrors.phone || "Format: +33 ou 06 ou 07"}
                  disabled={isLoading}
                />
              </div>
            </CardContent>
          </Card>

          {/* ACTIONS */}
          <div className="flex flex-col sm:flex-row gap-3 justify-end">
            <Button
              variant="outline"
              onClick={resetForm}
              disabled={isLoading || !isDirty}
              className="w-full sm:w-auto"
            >
              Annuler
            </Button>

            <Button
              onClick={handleSaveProfile}
              disabled={isLoading || !isDirty}
              className="w-full sm:w-auto"
            >
              {isLoading ? (
                <>
                  <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Enregistrer les modifications
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
