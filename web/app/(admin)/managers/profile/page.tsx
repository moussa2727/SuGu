"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  Save,
  Lock,
  Shield,
  CheckCircle,
  AlertCircle,
  Loader2,
  Clock,
  LogOut as LogOutIcon,
  LogOut,
} from "lucide-react";
import { ManagerLoader } from "@/src/components/shared/managers/manager-loader";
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
import { useAnalytics } from "@/src/hooks/useAnalytics";
import { useAuth } from "@/src/hooks/useAuth";
import { useUsers } from "@/src/hooks/useUsers";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";
import {
  updateProfileSchema,
  type UpdateProfileFormData,
} from "@/validators/user.validator";
import type { ZodIssue } from "zod";

export default function ManagerProfilePage() {
  const router = useRouter();
  const {
    user,
    isLoading: authLoading,
    isAuthenticated,
    updateUser,
  } = useAuth();
  const isManager = user?.role === "MANAGER";
  const { updateMyProfile, isLoading, error, clearError } = useUsers();
  const { fetchManagerDashboard } = useAnalytics();

  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  const handleSave = async () => {
    clearError();

    // Validation avec Zod
    const result = updateProfileSchema.safeParse(formData);

    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue: ZodIssue) => {
        const path = issue.path[0] as string;
        newErrors[path] = issue.message;
      });
      setErrors(newErrors);
      return;
    }

    const resultData = await updateMyProfile(formData as UpdateProfileFormData);
    if (resultData) {
      setIsEditing(false);
      setErrors({});

      // Update auth store with new user data
      updateUser(resultData);

      // Track analytics for profile update
      if (user?.id) {
        await fetchManagerDashboard(user.id);
      }
    }
  };

  const handlePasswordChange = async () => {
    clearError();

    const newErrors: Record<string, string> = {};

    if (!passwordData.currentPassword) {
      newErrors.currentPassword = "Le mot de passe actuel est requis";
    }
    if (!passwordData.newPassword) {
      newErrors.newPassword = "Le nouveau mot de passe est requis";
    } else if (passwordData.newPassword.length < 8) {
      newErrors.newPassword =
        "Le mot de passe doit contenir au moins 8 caractères";
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = "Les mots de passe ne correspondent pas";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      await useAuth().changePassword({
        old_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
      });

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setShowPasswordForm(false);
      setErrors({});

      // Track analytics for password change
      if (user?.id) {
        await fetchManagerDashboard(user.id);
      }
    } catch (error) {
      setErrors({
        password:
          error instanceof Error
            ? error.message
            : "Erreur lors du changement de mot de passe",
      });
    }
  };

  // Vérification d'authentification et rôle
  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Lock className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Connexion requise
          </h2>
          <p className="text-gray-500 mb-6">
            Connectez-vous pour accéder à votre profil
          </p>
          <Button
            onClick={() => router.push("/connexion")}
            className="bg-gray-900 hover:bg-gray-800"
          >
            Se connecter
          </Button>
        </div>
      </div>
    );
  }

  if (!authLoading && isAuthenticated && !isManager) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Accès non autorisé
          </h2>
          <p className="text-gray-500 mb-6">
            Cette page est réservée aux gestionnaires
          </p>
          <Button
            onClick={() => router.push("/")}
            className="bg-gray-900 hover:bg-gray-800"
          >
            Retour à l'accueil
          </Button>
        </div>
      </div>
    );
  }

  if (authLoading || !user) {
    return <ManagerLoader />;
  }

  return (
    <ManagerPageShell
      title="Mon Profil"
      description="Mettez à jour vos informations et contrôlez la sécurité de votre compte"
      accent="white"
      actions={
        <Button variant="outline" onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? "Annuler" : "Modifier"}
        </Button>
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          <div className="flex items-center">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span>{error}</span>
            <button
              onClick={clearError}
              className="ml-auto text-red-600 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Informations Personnelles</CardTitle>
          <CardDescription>
            Rôle: <span className="font-medium text-indigo-600">MANAGER</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">Prénom</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData({ ...formData, firstName: e.target.value })
                }
                disabled={!isEditing}
              />
              {errors.firstName && (
                <p className="text-sm text-red-500">{errors.firstName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Nom</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
                disabled={!isEditing}
              />
              {errors.lastName && (
                <p className="text-sm text-red-500">{errors.lastName}</p>
              )}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  disabled={true} // Email non modifiable
                  className="pl-10 bg-gray-50"
                />
              </div>
              <p className="text-xs text-gray-500">
                L'email ne peut pas être modifié
              </p>
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email}</p>
              )}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="phone">Téléphone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  disabled={!isEditing}
                  className="pl-10"
                />
              </div>
              {errors.phone && (
                <p className="text-sm text-red-500">{errors.phone}</p>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={isLoading}>
                <Save className="h-4 w-4 mr-2" />
                Enregistrer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sécurité</CardTitle>
          <CardDescription>
            Gérez votre mot de passe et les paramètres de sécurité
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Lock className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900">Mot de passe</p>
              <p className="text-sm text-gray-600">
                Dernière connexion:{" "}
                {user.lastLogin
                  ? new Date(user.lastLogin).toLocaleDateString("fr-FR")
                  : "Jamais"}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowPasswordForm(!showPasswordForm)}
            >
              <Shield className="h-4 w-4 mr-2" />
              {showPasswordForm ? "Annuler" : "Changer le mot de passe"}
            </Button>
          </div>

          {showPasswordForm && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Mot de passe actuel</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      currentPassword: e.target.value,
                    })
                  }
                />
                {errors.currentPassword && (
                  <p className="text-sm text-red-500">
                    {errors.currentPassword}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                />
                {errors.newPassword && (
                  <p className="text-sm text-red-500">{errors.newPassword}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">
                  Confirmer le mot de passe
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirmPassword: e.target.value,
                    })
                  }
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-red-500">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
              {errors.password && (
                <p className="text-sm text-red-500">{errors.password}</p>
              )}
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPasswordForm(false);
                    setPasswordData({
                      currentPassword: "",
                      newPassword: "",
                      confirmPassword: "",
                    });
                    setErrors({});
                  }}
                >
                  Annuler
                </Button>
                <Button onClick={handlePasswordChange} disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Traitement...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Mettre à jour
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Sessions Actives</CardTitle>
          <CardDescription>Gérez vos sessions de connexion</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Clock className="h-6 w-6 text-purple-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900">Sessions</p>
              <p className="text-sm text-gray-600">
                Gérez les appareils connectés à votre compte
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowSessions(!showSessions)}
            >
              <Clock className="h-4 w-4 mr-2" />
              {showSessions ? "Masquer" : "Voir les sessions"}
            </Button>
          </div>

          {showSessions && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Session actuelle - {new Date().toLocaleDateString("fr-FR")}
                </p>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                  Actuelle
                </span>
              </div>
              <div className="border-t pt-4">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    try {
                      await useAuth().logout();
                      router.push("/connexion");
                    } catch (error) {
                      console.error("Error logging out:", error);
                    }
                  }}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Déconnecter toutes les sessions
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statut du compte */}
      <Card>
        <CardHeader>
          <CardTitle>Statut du Compte</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900">Statut actuel</p>
              <p className="text-sm text-gray-600">
                {user.isActive ? (
                  <span className="flex items-center text-green-600 mt-1">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Compte actif
                  </span>
                ) : (
                  <span className="flex items-center text-red-600 mt-1">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Compte inactif
                  </span>
                )}
              </p>
            </div>
            {user.isTemporarilyLoggedOut && user.logoutUntil && (
              <div className="text-right">
                <p className="text-sm text-amber-600">
                  Compte suspendu jusqu'au{" "}
                  {new Date(user.logoutUntil).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </ManagerPageShell>
  );
}
