"use client";

import { useState } from "react";
import Link from "next/link";
import { User, Mail, Phone, Lock, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/src/components/ui/alert";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/src/components/ui/card";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useAuth } from "@/src/hooks/useAuth";
import type { z } from "zod";
import {
  RegisterFormData,
  registerSchema,
} from "@/src/validators/auth.validator";

interface RegisterFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

// Type pour le formulaire (inclut les champs frontend uniquement)
interface RegisterFormState extends RegisterFormData {
  confirmPassword: string;
  acceptTerms: boolean;
}

export function RegisterForm({ onSuccess, onError }: RegisterFormProps) {
  const { register, isLoading, error, clearError } = useAuth();

  const [formData, setFormData] = useState<RegisterFormState>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (
    field: keyof RegisterFormState,
    value: string | boolean,
  ) => {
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

    // Validation manuelle des champs frontend
    const errors: Record<string, string> = {};

    // Vérifier que les mots de passe correspondent
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Les mots de passe ne correspondent pas";
    }

    // Vérifier que les conditions sont acceptées
    if (!formData.acceptTerms) {
      errors.acceptTerms = "Vous devez accepter les conditions générales";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    // Validation Zod pour les champs backend
    const zodValidation = registerSchema.safeParse({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
    });

    if (!zodValidation.success) {
      const zodErrors: Record<string, string> = {};
      zodValidation.error.issues.forEach((issue: z.ZodIssue) => {
        const pathKey = issue.path[0]?.toString() || "firstName";
        zodErrors[pathKey] = issue.message;
      });
      setFieldErrors(zodErrors);
      return;
    }

    const result = await register(zodValidation.data);

    if (result.error) {
      onError?.(result.error);
      return;
    }

    onSuccess?.();
  };

  return (
    <Card className="w-full shadow-xl">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">
          Inscription
        </CardTitle>
        <CardDescription>Créez votre compte pour commencer</CardDescription>
      </CardHeader>
      <CardContent className="py-3">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Prénom et Nom - 2 colonnes */}
          <div className="grid grid-cols-2 gap-4">
            {/* Prénom */}
            <div className="space-y-2">
              <Label htmlFor="firstName">Prénom</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <Input
                  id="firstName"
                  type="text"
                  placeholder="Jean"
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  className={`pl-9 ${fieldErrors.firstName ? "border-red-500" : ""}`}
                  disabled={isLoading}
                  required
                />
              </div>
              {fieldErrors.firstName && (
                <p className="text-sm text-red-600">{fieldErrors.firstName}</p>
              )}
            </div>

            {/* Nom */}
            <div className="space-y-2">
              <Label htmlFor="lastName">Nom</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <Input
                  id="lastName"
                  type="text"
                  placeholder="Dupont"
                  value={formData.lastName}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  className={`pl-9 ${fieldErrors.lastName ? "border-red-500" : ""}`}
                  disabled={isLoading}
                  required
                />
              </div>
              {fieldErrors.lastName && (
                <p className="text-sm text-red-600">{fieldErrors.lastName}</p>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                id="email"
                type="email"
                placeholder="vous@exemple.com"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                className={`pl-9 ${fieldErrors.email ? "border-red-500" : ""}`}
                disabled={isLoading}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="text-sm text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          {/* Téléphone */}
          <div className="space-y-2">
            <Label htmlFor="phone">Téléphone</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                id="phone"
                type="tel"
                placeholder="+33 6 12 34 56 78"
                value={formData.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
                className={`pl-9 ${fieldErrors.phone ? "border-red-500" : ""}`}
                disabled={isLoading}
                required
              />
            </div>
            {fieldErrors.phone && (
              <p className="text-sm text-red-600">{fieldErrors.phone}</p>
            )}
          </div>

          {/* Mot de passe */}
          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                id="password"
                type="password"
                placeholder="********"
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                className={`pl-9 ${fieldErrors.password ? "border-red-500" : ""}`}
                disabled={isLoading}
                required
              />
            </div>
            {fieldErrors.password && (
              <p className="text-sm text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          {/* Confirmer le mot de passe */}
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                id="confirmPassword"
                type="password"
                placeholder="********"
                value={formData.confirmPassword}
                onChange={(e) =>
                  handleChange("confirmPassword", e.target.value)
                }
                className={`pl-9 ${fieldErrors.confirmPassword ? "border-red-500" : ""}`}
                disabled={isLoading}
                required
              />
            </div>
            {fieldErrors.confirmPassword && (
              <p className="text-sm text-red-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          {/* Acceptation des conditions */}
          <div className="space-y-3">
            <div className="flex items-start space-x-2">
              <Checkbox
                id="acceptTerms"
                checked={formData.acceptTerms}
                onCheckedChange={(checked: boolean | "indeterminate") =>
                  handleChange("acceptTerms", checked === true)
                }
                disabled={isLoading}
              />
              <div className="grid gap-1.5 leading-none">
                <Label
                  htmlFor="acceptTerms"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  J&apos;accepte les{" "}
                  <Link
                    href="/conditions-generales"
                    className="text-blue-600 hover:text-blue-500"
                  >
                    conditions générales
                  </Link>
                </Label>
                {fieldErrors.acceptTerms && (
                  <p className="text-sm text-red-600">
                    {fieldErrors.acceptTerms}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full"
            size="lg"
          >
            {isLoading ? "Inscription en cours..." : "S'inscrire"}
          </Button>

          <div className="text-center text-sm">
            <span className="text-gray-600">Vous avez déjà un compte ? </span>
            <Link
              href="/connexion"
              className="text-blue-600 hover:text-blue-500 font-medium transition-colors"
            >
              Se connecter
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
