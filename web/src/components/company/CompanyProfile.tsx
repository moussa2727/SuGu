// components/company/CompanyProfile.tsx
"use client";

import { useState, useEffect } from "react";
import { Building2, TrendingUp, Package, AlertTriangle } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useCompany } from "@/src/hooks/useCompany";
import { cn } from "@/src/lib/utils";
import { CompanyForm } from "./CompanyForm";

interface CompanyProfileProps {
  className?: string;
}

export function CompanyProfile({ className }: CompanyProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const {
    myCompany,
    stats,
    isLoading,
    error,
    fetchMyCompany,
    fetchMyCompanyStats,
    clearError,
  } = useCompany();

  useEffect(() => {
    fetchMyCompany();
    fetchMyCompanyStats();
  }, [fetchMyCompany, fetchMyCompanyStats]);

  const handleSuccess = () => {
    setIsEditing(false);
    fetchMyCompany();
    fetchMyCompanyStats();
  };

  const handleRetry = () => {
    clearError();
    fetchMyCompany();
    fetchMyCompanyStats();
  };

  if (isLoading && !myCompany) {
    return <CompanyProfileSkeleton />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-2">{error}</p>
        <Button variant="outline" onClick={handleRetry}>
          Réessayer
        </Button>
      </div>
    );
  }

  // Pas de société créée - afficher le formulaire de création
  if (!myCompany && !isEditing) {
    return (
      <div className={cn("space-y-6", className)}>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 mx-auto text-gray-300 mb-3" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Vous n'avez pas encore créé votre société
              </h3>
              <p className="text-gray-500 mb-4">
                Créez votre profil société pour commencer à vendre vos produits
              </p>
              <Button onClick={() => setIsEditing(true)}>
                Créer ma société
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isEditing) {
    return (
      <CompanyForm
        mode="edit"
        onSuccess={handleSuccess}
        onCancel={() => setIsEditing(false)}
        className={className}
      />
    );
  }

  // Affichage du profil société
  return (
    <div className={cn("space-y-6", className)}>
      {/* Company Info */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Informations société</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
          >
            Modifier
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {myCompany?.logoUrl && (
            <div className="flex justify-center mb-4">
              <img
                src={myCompany.logoUrl}
                alt={myCompany.companyName}
                className="h-24 w-24 object-contain rounded-lg"
              />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Nom de la société</p>
              <p className="font-medium text-gray-900">
                {myCompany?.companyName}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Slug</p>
              <p className="font-mono text-sm">{myCompany?.companySlug}</p>
            </div>
            {myCompany?.siret && (
              <div>
                <p className="text-sm text-gray-500">SIRET</p>
                <p className="font-mono text-sm">{myCompany.siret}</p>
              </div>
            )}
            {myCompany?.website && (
              <div>
                <p className="text-sm text-gray-500">Site web</p>
                <a
                  href={myCompany.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 text-sm hover:underline"
                >
                  {myCompany.website}
                </a>
              </div>
            )}
            {myCompany?.address && (
              <div className="col-span-2">
                <p className="text-sm text-gray-500">Adresse</p>
                <p className="text-sm text-gray-900">
                  {myCompany.address}
                  {myCompany.city && `, ${myCompany.city}`}
                  {myCompany.country && `, ${myCompany.country}`}
                </p>
              </div>
            )}
            {myCompany?.description && (
              <div className="col-span-2">
                <p className="text-sm text-gray-500">Description</p>
                <p className="text-sm text-gray-900">{myCompany.description}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Statistiques</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <Package className="h-5 w-5 mx-auto text-gray-500 mb-1" />
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalProducts}
                </p>
                <p className="text-xs text-gray-500">Total produits</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <Package className="h-5 w-5 mx-auto text-green-500 mb-1" />
                <p className="text-2xl font-bold text-gray-900">
                  {stats.activeProducts}
                </p>
                <p className="text-xs text-gray-500">Produits actifs</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <AlertTriangle className="h-5 w-5 mx-auto text-yellow-500 mb-1" />
                <p className="text-2xl font-bold text-gray-900">
                  {stats.lowStockProducts}
                </p>
                <p className="text-xs text-gray-500">Stock bas</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <TrendingUp className="h-5 w-5 mx-auto text-blue-500 mb-1" />
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalValueTTC?.toFixed(0)} €
                </p>
                <p className="text-xs text-gray-500">Valeur totale</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function CompanyProfileSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-20" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export default CompanyProfile;
