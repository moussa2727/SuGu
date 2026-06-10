"use client";

import { useState, useEffect } from "react";
import { Building2, Globe, MapPin, Save, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { useCompany } from "@/src/hooks/useCompany";
import { cn } from "@/src/lib/utils";
import type { CreateCompanyData, UpdateCompanyData } from "@/src/types/company";
import {
  createCompanySchema,
  updateCompanySchema,
} from "@/validators/company.validator";
import type { ZodError } from "zod";

interface CompanyFormProps {
  mode?: "create" | "edit";
  onSuccess?: () => void;
  onCancel?: () => void;
  className?: string;
}

type ValidationErrors = Record<string, string>;

export function CompanyForm({
  mode = "create",
  onSuccess,
  onCancel,
  className,
}: CompanyFormProps) {
  const {
    myCompany,
    isLoading: storeLoading,
    error: storeError,
    createMyCompany,
    updateMyCompany,
    clearError,
    fetchMyCompany,
  } = useCompany();

  const [formData, setFormData] = useState({
    companyName: "",
    companySlug: "",
    logoUrl: "",
    description: "",
    address: "",
    city: "",
    country: "MA",
    website: "",
    siret: "",
  });

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {},
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLoading = storeLoading || isSubmitting;

  useEffect(() => {
    if (mode === "edit" && !myCompany) {
      fetchMyCompany();
    }
  }, [mode, myCompany, fetchMyCompany]);

  useEffect(() => {
    if (mode === "edit" && myCompany) {
      setFormData({
        companyName: myCompany.companyName || "",
        companySlug: myCompany.companySlug || "",
        logoUrl: myCompany.logoUrl || "",
        description: myCompany.description || "",
        address: myCompany.address || "",
        city: myCompany.city || "",
        country: myCompany.country || "MA",
        website: myCompany.website || "",
        siret: myCompany.siret || "",
      });
    }
  }, [mode, myCompany]);

  const generateSlug = () => {
    const slug = formData.companyName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    setFormData((prev) => ({ ...prev, companySlug: slug }));
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
    if (storeError) {
      clearError();
    }
  };

  // ✅ Validation Zod corrigée - utilisation de .issues au lieu de .errors
  const validateForm = (): boolean => {
    try {
      const dataToValidate = {
        companyName: formData.companyName,
        companySlug: formData.companySlug || undefined,
        logoUrl: formData.logoUrl || undefined,
        description: formData.description || undefined,
        address: formData.address || undefined,
        city: formData.city || undefined,
        country: formData.country || undefined,
        website: formData.website || undefined,
        siret: formData.siret || undefined,
        commissionRate: 2.5,
      };

      const schema =
        mode === "create" ? createCompanySchema : updateCompanySchema;
      schema.parse(dataToValidate);
      setValidationErrors({});
      return true;
    } catch (error) {
      // ✅ Correction : ZodError utilise 'issues', pas 'errors'
      const zodError = error as ZodError;
      const errors: ValidationErrors = {};

      // ✅ Parcours correct des issues Zod
      for (const issue of zodError.issues) {
        const path = issue.path[0];
        if (typeof path === "string") {
          errors[path] = issue.message;
        }
      }

      setValidationErrors(errors);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.companyName || formData.companyName.length < 2) {
      setValidationErrors({
        companyName: "Le nom doit contenir au moins 2 caractères",
      });
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    clearError();

    try {
      const submitData = {
        companyName: formData.companyName,
        companySlug: formData.companySlug || undefined,
        logoUrl: formData.logoUrl || undefined,
        description: formData.description || undefined,
        address: formData.address || undefined,
        city: formData.city || undefined,
        country: formData.country || undefined,
        website: formData.website || undefined,
        siret: formData.siret || undefined,
      };

      let result;
      if (mode === "create") {
        result = await createMyCompany({
          ...submitData,
          commissionRate: 2.5,
        } as CreateCompanyData);
      } else {
        result = await updateMyCompany(submitData as UpdateCompanyData);
      }

      if (result) {
        onSuccess?.();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className={cn("border-gray-100", className)}>
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-gray-400" />
            <h2 className="font-semibold text-gray-900">
              {mode === "create" ? "Créer ma société" : "Modifier ma société"}
            </h2>
          </div>
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              Annuler
            </Button>
          )}
        </div>

        {storeError && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
            {storeError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label
              htmlFor="companyName"
              className={validationErrors.companyName ? "text-red-500" : ""}
            >
              Nom de la société *
            </Label>
            <Input
              id="companyName"
              value={formData.companyName}
              onChange={(e) => handleInputChange("companyName", e.target.value)}
              placeholder="Ma Société"
              className={validationErrors.companyName ? "border-red-500" : ""}
              disabled={isLoading}
            />
            {validationErrors.companyName && (
              <p className="text-xs text-red-500">
                {validationErrors.companyName}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="companySlug">Slug (URL)</Label>
            <div className="flex gap-2">
              <Input
                id="companySlug"
                value={formData.companySlug}
                onChange={(e) =>
                  handleInputChange("companySlug", e.target.value)
                }
                placeholder="ma-societe"
                disabled={isLoading}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={generateSlug}
                disabled={isLoading || !formData.companyName}
                title="Générer automatiquement"
              >
                <Globe className="h-4 w-4" />
              </Button>
            </div>
            {validationErrors.companySlug && (
              <p className="text-xs text-red-500">
                {validationErrors.companySlug}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="logoUrl">URL du logo</Label>
          <Input
            id="logoUrl"
            value={formData.logoUrl}
            onChange={(e) => handleInputChange("logoUrl", e.target.value)}
            placeholder="https://example.com/logo.png"
            disabled={isLoading}
          />
          {validationErrors.logoUrl && (
            <p className="text-xs text-red-500">{validationErrors.logoUrl}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleInputChange("description", e.target.value)}
            placeholder="Description de votre société..."
            rows={3}
            disabled={isLoading}
          />
          {validationErrors.description && (
            <p className="text-xs text-red-500">
              {validationErrors.description}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="address" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Adresse
          </Label>
          <Input
            id="address"
            value={formData.address}
            onChange={(e) => handleInputChange("address", e.target.value)}
            placeholder="123 Rue Example"
            disabled={isLoading}
          />
          {validationErrors.address && (
            <p className="text-xs text-red-500">{validationErrors.address}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">Ville</Label>
            <Input
              id="city"
              value={formData.city}
              onChange={(e) => handleInputChange("city", e.target.value)}
              placeholder="Casablanca"
              disabled={isLoading}
            />
            {validationErrors.city && (
              <p className="text-xs text-red-500">{validationErrors.city}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="country">Pays (code ISO)</Label>
            <Input
              id="country"
              value={formData.country}
              onChange={(e) => handleInputChange("country", e.target.value)}
              placeholder="MA"
              maxLength={5}
              disabled={isLoading}
            />
            {validationErrors.country && (
              <p className="text-xs text-red-500">{validationErrors.country}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="website">Site web</Label>
            <Input
              id="website"
              value={formData.website}
              onChange={(e) => handleInputChange("website", e.target.value)}
              placeholder="https://masociete.ma"
              disabled={isLoading}
            />
            {validationErrors.website && (
              <p className="text-xs text-red-500">{validationErrors.website}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="siret">SIRET</Label>
            <Input
              id="siret"
              value={formData.siret}
              onChange={(e) => handleInputChange("siret", e.target.value)}
              placeholder="12345678901234"
              maxLength={20}
              disabled={isLoading}
            />
            {validationErrors.siret && (
              <p className="text-xs text-red-500">{validationErrors.siret}</p>
            )}
          </div>
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-gray-900 hover:bg-gray-800"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              {mode === "create" ? "Création..." : "Enregistrement..."}
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              {mode === "create" ? "Créer ma société" : "Mettre à jour"}
            </>
          )}
        </Button>
      </form>
    </Card>
  );
}

export default CompanyForm;
