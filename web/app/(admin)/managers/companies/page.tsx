"use client";

import { useState, useEffect } from "react";
import {
  Building2,
  MapPin,
  Globe,
  Phone,
  Mail,
  Star,
  Package,
  TrendingUp,
  Shield,
  Lock,
  AlertTriangle,
  RefreshCw,
  Edit,
  Upload,
  CheckCircle,
  XCircle,
  Plus,
} from "lucide-react";
import { ManagerLoader } from "@/src/components/shared/managers/manager-loader";
import { Alert, AlertDescription, AlertTitle } from "@/src/components/ui/alert";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { useAuth } from "@/src/hooks/useAuth";
import { useCompany } from "@/src/hooks/useCompany";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";

export default function ManagerCompaniesPage() {
  const { user, isAuthenticated } = useAuth();
  const isManager = user?.role === "MANAGER";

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
    if (isManager && isAuthenticated) {
      fetchMyCompany();
      fetchMyCompanyStats();
    }
  }, [isManager, isAuthenticated, fetchMyCompany, fetchMyCompanyStats]);

  const handleRefresh = () => {
    clearError();
    fetchMyCompany();
    fetchMyCompanyStats();
  };

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("fr-FR").format(value || 0);
  };

  if (isLoading && !myCompany) {
    return <ManagerLoader />;
  }

  if (!isManager) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-gray-500">
          <Shield className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>Accès réservé aux gestionnaires</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ManagerPageShell
        title="Mon Entreprise"
        description="Gérez les informations de votre entreprise"
        accent="red"
        actions={
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Réessayer
          </Button>
        }
      >
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Erreur de chargement</AlertTitle>
          <AlertDescription>
            {error}
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={handleRefresh}
            >
              Réessayer
            </Button>
          </AlertDescription>
        </Alert>
      </ManagerPageShell>
    );
  }

  if (!myCompany) {
    return (
      <ManagerPageShell
        title="Mon Entreprise"
        description="Créez votre entreprise pour démarrer votre gestion"
        accent="red"
      >
        <Card className="text-center py-12 border-rose-100 bg-rose-50/80">
          <Building2 className="h-16 w-16 mx-auto mb-4 text-rose-500" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucune entreprise trouvée
          </h3>
          <p className="text-gray-500 mb-6">
            Vous devez créer une entreprise pour gérer vos produits
          </p>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Créer mon entreprise
          </Button>
        </Card>
      </ManagerPageShell>
    );
  }

  return (
    <ManagerPageShell
      title="Mon Entreprise"
      description="Gérez les informations de votre entreprise"
      accent="red"
      actions={
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
            />
            Actualiser
          </Button>
          <Button>
            <Edit className="h-4 w-4 mr-2" />
            Modifier
          </Button>
        </div>
      }
    >
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              {myCompany.logoUrl ? (
                <img
                  src={myCompany.logoUrl}
                  alt={myCompany.companyName}
                  className="w-16 h-16 rounded-lg object-cover"
                />
              ) : (
                <div className="w-16 h-16 bg-linear-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-2xl">
                  {myCompany.companyName.charAt(0)}
                </div>
              )}
              <div>
                <CardTitle className="text-2xl">
                  {myCompany.companyName}
                </CardTitle>
                <CardDescription className="flex items-center space-x-2 mt-1">
                  <Badge
                    variant={myCompany.isVerified ? "success" : "secondary"}
                  >
                    {myCompany.isVerified ? (
                      <>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Vérifié
                      </>
                    ) : (
                      "Non vérifié"
                    )}
                  </Badge>
                  <Badge
                    variant={
                      myCompany.companyIsActive ? "default" : "destructive"
                    }
                  >
                    {myCompany.companyIsActive ? "Actif" : "Inactif"}
                  </Badge>
                </CardDescription>
              </div>
            </div>
            <Button variant="outline" size="sm">
              <Upload className="h-4 w-4 mr-2" />
              Changer le logo
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-3">
              <MapPin className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Adresse</p>
                <p className="font-medium text-gray-900">
                  {myCompany.address || "Non renseignée"}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Globe className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Site web</p>
                <p className="font-medium text-gray-900">
                  {myCompany.website ? (
                    <a
                      href={myCompany.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {myCompany.website}
                    </a>
                  ) : (
                    "Non renseigné"
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Téléphone</p>
                <p className="font-medium text-gray-900">
                  {user?.phone || "Non renseigné"}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Mail className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium text-gray-900">
                  {user?.email || "Non renseigné"}
                </p>
              </div>
            </div>
          </div>
          {myCompany.description && (
            <div className="pt-4 border-t">
              <p className="text-sm text-gray-500 mb-2">Description</p>
              <p className="text-gray-900">{myCompany.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Produits totaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {formatNumber(myCompany.totalProducts || 0)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {formatNumber(myCompany.activeProducts || 0)} actifs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Note moyenne
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {myCompany.averageRating?.toFixed(1) || "0"}
              </span>
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= (myCompany.averageRating || 0)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {formatNumber(myCompany.ratedProductCount || 0)} produits notés
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Taux de commission
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {myCompany.commissionRate}%
            </div>
            <p className="text-xs text-gray-500 mt-1">Sur chaque vente</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Statut
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge
              variant={myCompany.companyIsActive ? "success" : "destructive"}
              className="text-sm"
            >
              {myCompany.companyIsActive
                ? "Entreprise active"
                : "Entreprise inactive"}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Stats */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Statistiques détaillées</CardTitle>
            <CardDescription>Informations sur votre catalogue</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Produits totaux</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumber(stats.totalProducts)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Produits actifs</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumber(stats.activeProducts)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Stock faible</span>
                  <span className="font-semibold text-orange-600">
                    {formatNumber(stats.lowStockProducts)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Rupture de stock
                  </span>
                  <span className="font-semibold text-red-600">
                    {formatNumber(stats.outOfStockProducts)}
                  </span>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Valeur totale HT
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatPrice(stats.totalValueHT)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Valeur totale TTC
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatPrice(stats.totalValueTTC)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {/* Verification Info */}
      {myCompany.isVerified && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-green-900">
                  Entreprise vérifiée
                </p>
                <p className="text-sm text-green-700">
                  Vérifiée le{" "}
                  {myCompany.verifiedAt
                    ? new Date(myCompany.verifiedAt).toLocaleDateString("fr-FR")
                    : "N/A"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </ManagerPageShell>
  );
}
