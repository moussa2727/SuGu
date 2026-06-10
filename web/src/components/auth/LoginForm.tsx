// LoginForm.tsx - Version corrigée
"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Lock, AlertCircle } from "lucide-react";
import { useAuth } from "@/src/hooks/useAuth";
import type { z } from "zod";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { LoginFormData, loginSchema } from "@/src/validators/auth.validator";

interface LoginFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function LoginForm({ onSuccess, onError }: LoginFormProps) {
  const { login, isLoading, error, clearError } = useAuth();
  const [formData, setFormData] = useState<LoginFormData>({
    email: "",
    password: "",
    remember_me: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (
    field: keyof LoginFormData,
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

    try {
      const validation = loginSchema.safeParse(formData);

      if (!validation.success) {
        const errors: Record<string, string> = {};
        validation.error.issues.forEach((issue: z.ZodIssue) => {
          const pathKey = issue.path[0]?.toString() || "email";
          errors[pathKey] = issue.message;
        });
        setFieldErrors(errors);
        return;
      }

      await login(validation.data);
      onSuccess?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Erreur de connexion";
      onError?.(errorMessage);
    }
  };

  return (
    <Card className="w-full shadow-xl">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">
          Connexion
        </CardTitle>
        <CardDescription>
          Entrez vos identifiants pour accéder à votre compte
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Champ Email */}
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

          {/* Champ Mot de passe */}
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

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="remember_me"
                checked={formData.remember_me}
                onCheckedChange={(checked: boolean | "indeterminate") =>
                  handleChange("remember_me", checked === true)
                }
                disabled={isLoading}
              />
              <Label
                htmlFor="remember_me"
                className="text-sm font-medium leading-none"
              >
                Se souvenir de moi
              </Label>
            </div>

            <Link
              href="/mot-de-passe-oublie"
              className="text-sm text-blue-600 hover:text-blue-500 transition-colors"
            >
              Mot de passe oublié ?
            </Link>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full"
            size="lg"
          >
            {isLoading ? "Connexion en cours..." : "Se connecter"}
          </Button>

          <div className="text-center text-sm">
            <span className="text-gray-600">Pas encore de compte ? </span>
            <Link
              href="/inscription"
              className="text-blue-600 hover:text-blue-500 font-medium transition-colors"
            >
              S&apos;inscrire
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
