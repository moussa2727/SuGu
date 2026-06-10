"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/src/components/ui/alert";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useAuth } from "@/src/hooks/useAuth";
import {
  resetPasswordSchema,
  type ResetPasswordFormData,
} from "@/src/validators/auth.validator";
import type { z } from "zod";

interface ResetPasswordFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function ResetPasswordForm({
  onSuccess,
  onError,
}: ResetPasswordFormProps) {
  const { resetPassword, isLoading, error, clearError } = useAuth();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [formData, setFormData] = useState<ResetPasswordFormData>({
    token,
    new_password: "",
    confirmNewPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (field: keyof ResetPasswordFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (error) {
      clearError();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validation = resetPasswordSchema.safeParse(formData);

      if (!validation.success) {
        const errors: Record<string, string> = {};
        validation.error.issues.forEach((issue: z.ZodIssue) => {
          const pathKey = issue.path[0]?.toString() || "new_password";
          errors[pathKey] = issue.message;
        });
        setFieldErrors(errors);
        return;
      }

      const result = await resetPassword({
        token: validation.data.token,
        new_password: validation.data.new_password,
      });

      if (result.message) {
        onError?.(result.message);
        return;
      }

      setIsSuccess(true);
      onSuccess?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Erreur lors de la réinitialisation";
      onError?.(errorMessage);
    }
  };

  if (!token) {
    return (
      <Card className="w-full shadow-xl">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="mb-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Lien invalide
            </h2>
            <p className="text-gray-600 mb-6">
              Ce lien de réinitialisation est invalide ou a expiré.
            </p>
            <Button asChild className="w-full">
              <Link href="/mot-de-passe-oublie">Demander un nouveau lien</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isSuccess) {
    return (
      <Card className="w-full shadow-xl">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Mot de passe réinitialisé !
            </h2>
            <p className="text-gray-600 mb-6">
              Votre mot de passe a été réinitialisé avec succès.
            </p>
            <Button asChild className="w-full">
              <Link href="/connexion">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Se connecter
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full shadow-xl">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">
          Réinitialiser le mot de passe
        </CardTitle>
        <CardDescription>Choisissez votre nouveau mot de passe</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Nouveau mot de passe */}
          <div className="space-y-2">
            <Label htmlFor="new_password">Nouveau mot de passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                id="new_password"
                type="password"
                placeholder="********"
                value={formData.new_password}
                onChange={(e) => handleChange("new_password", e.target.value)}
                className={`pl-9 ${fieldErrors.new_password ? "border-red-500" : ""}`}
                disabled={isLoading}
                required
              />
            </div>
            {fieldErrors.new_password && (
              <p className="text-sm text-red-600">{fieldErrors.new_password}</p>
            )}
          </div>

          {/* Confirmer le nouveau mot de passe */}
          <div className="space-y-2">
            <Label htmlFor="confirmNewPassword">
              Confirmer le nouveau mot de passe
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                id="confirmNewPassword"
                type="password"
                placeholder="********"
                value={formData.confirmNewPassword}
                onChange={(e) =>
                  handleChange("confirmNewPassword", e.target.value)
                }
                className={`pl-9 ${fieldErrors.confirmNewPassword ? "border-red-500" : ""}`}
                disabled={isLoading}
                required
              />
            </div>
            {fieldErrors.confirmNewPassword && (
              <p className="text-sm text-red-600">
                {fieldErrors.confirmNewPassword}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full"
            size="lg"
          >
            {isLoading
              ? "Réinitialisation..."
              : "Réinitialiser le mot de passe"}
          </Button>

          <div className="text-center">
            <Link
              href="/connexion"
              className="text-sm text-blue-600 hover:text-blue-500 transition-colors inline-flex items-center"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Retour à la connexion
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
