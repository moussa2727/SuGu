"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart3,
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  Calendar,
  RefreshCw,
  Star,
  AlertTriangle,
  CheckCircle2,
  Percent,
  CreditCard,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { useAnalytics } from "@/src/hooks/useAnalytics";
import { useAuth } from "@/src/hooks/useAuth";
import { dashboardComparisonSchema } from "@/src/validators/analytics.validator";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";

// Composant CardMetric personnalisé si nécessaire
function CardMetric({
  title,
  value,
  icon,
  gradient = false,
  trend,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  gradient?: boolean;
  trend?: { value: number; label: string; positive: boolean };
}) {
  return (
    <Card
      className={`${gradient ? "bg-linear-to-br from-blue-50 to-white border-blue-100" : ""}`}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-gray-600 flex justify-between">
          {title}
          {icon}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`text-2xl font-bold ${gradient ? "text-blue-600" : "text-gray-900"}`}
        >
          {value}
        </div>
        {trend && (
          <div className="flex items-center gap-2 mt-1">
            <Badge
              variant="secondary"
              className={
                trend.positive
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }
            >
              {trend.positive ? "+" : ""}
              {trend.value.toFixed(1)}%
            </Badge>
            <span className="text-xs text-gray-500">{trend.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ManagerAnalyticsPage() {
  const { user, isAuthenticated } = useAuth();
  const isManager = user?.role === "MANAGER";

  const {
    dashboardStats,
    salesReport,
    topProducts,
    managerDashboard,
    commissions,
    commissionsSummary,
    comparisonData,
    isLoading: analyticsLoading,
    error: analyticsError,
    fetchDashboardStats,
    fetchSalesReport,
    fetchTopProducts,
    fetchManagerDashboard,
    fetchManagerRevenueCalculation,
    fetchManagerComparison,
    fetchManagerCommissions,
    clearError,
  } = useAnalytics();

  const [selectedPeriod, setSelectedPeriod] = useState<"7" | "30" | "90">("30");
  const [selectedInterval, setSelectedInterval] = useState<
    "day" | "week" | "month" | "year"
  >("month");
  const [showComparison, setShowComparison] = useState(false);

  // Calculer les dates de période
  const getPeriodDates = useCallback(() => {
    const days = parseInt(selectedPeriod);
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - days);
    return { fromISO: from.toISOString(), toISO: to.toISOString(), days };
  }, [selectedPeriod]);

  // Charger toutes les données du manager via les routes existantes
  const loadManagerData = useCallback(async () => {
    if (!isManager || !isAuthenticated) return;

    const { fromISO, toISO, days } = getPeriodDates();
    const managerId = user?.managerProfileId || user?.id;

    if (!managerId) {
      console.error("Manager ID non disponible");
      return;
    }

    // Charger les données en parallèle
    await Promise.allSettled([
      fetchDashboardStats(),
      fetchSalesReport(days),
      fetchTopProducts(10),
      fetchManagerDashboard(managerId, fromISO, toISO),
      fetchManagerRevenueCalculation(managerId, fromISO, toISO),
      fetchManagerCommissions(managerId),
    ]);

    // Charger les données de comparaison si activé
    if (showComparison) {
      const params = dashboardComparisonSchema.parse({
        managerId,
        interval: selectedInterval,
      });
      await fetchManagerComparison(params);
    }
  }, [
    isManager,
    isAuthenticated,
    user?.id,
    user?.managerProfileId,
    getPeriodDates,
    fetchDashboardStats,
    fetchSalesReport,
    fetchTopProducts,
    fetchManagerDashboard,
    fetchManagerRevenueCalculation,
    fetchManagerCommissions,
    fetchManagerComparison,
    showComparison,
    selectedInterval,
  ]);

  // Chargement initial et rechargement périodique
  useEffect(() => {
    if (isManager && isAuthenticated && user?.managerProfileId) {
      loadManagerData();
    }
  }, [
    isManager,
    isAuthenticated,
    user?.managerProfileId,
    selectedPeriod,
    showComparison,
    selectedInterval,
    loadManagerData,
  ]);

  const handleRefresh = () => {
    clearError();
    loadManagerData();
  };

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0);
  };

  const formatPercentage = (value: number) => {
    return `${((value || 0) * 100).toFixed(1)}%`;
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("fr-FR").format(value || 0);
  };

  const isLoading = analyticsLoading;
  const displayError = analyticsError;
  if (displayError) {
    return (
      <ManagerPageShell
        title="Analytics Manager"
        description="Tableau de bord et statistiques de votre entreprise"
        accent="blue"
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
            {displayError}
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

  return (
    <ManagerPageShell
      title="Analytics Manager"
      description="Tableau de bord et statistiques de votre entreprise"
      accent="blue"
      actions={
        <div className="flex flex-wrap gap-3">
          <Select
            value={selectedPeriod}
            onValueChange={(value: "7" | "30" | "90") =>
              setSelectedPeriod(value)
            }
          >
            <SelectTrigger className="w-45">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Période" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 derniers jours</SelectItem>
              <SelectItem value="30">30 derniers jours</SelectItem>
              <SelectItem value="90">90 derniers jours</SelectItem>
            </SelectContent>
          </Select>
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
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <CardMetric
          title="Chiffre d'affaires"
          value={formatPrice(managerDashboard?.revenue?.thisMonth || 0)}
          icon={<DollarSign className="h-5 w-5" />}
          gradient
        />

        <CardMetric
          title="Commandes"
          value={formatNumber(managerDashboard?.orders?.total || 0)}
          icon={<ShoppingCart className="h-5 w-5" />}
          trend={{
            value: comparisonData?.orders?.total?.evolutionPercent || 0,
            label: `+${managerDashboard?.orders?.today || 0} aujourd'hui`,
            positive:
              (comparisonData?.orders?.total?.evolutionPercent || 0) >= 0,
          }}
        />

        <CardMetric
          title="Panier moyen"
          value={formatPrice(managerDashboard?.orders?.averageOrderValue || 0)}
          icon={<CreditCard className="h-5 w-5" />}
        />

        <CardMetric
          title="Taux de conversion"
          value={formatPercentage(
            managerDashboard?.conversion?.cartToOrderRate || 0,
          )}
          icon={<Percent className="h-5 w-5" />}
        />
      </div>

      {/* Deuxième ligne de KPI */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-linear-to-br from-blue-50 to-white border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Commission totale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {formatPrice(commissionsSummary?.totalAmount || 0)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {commissions?.length || 0} commission
              {commissions?.length !== 1 ? "s" : ""}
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
                {managerDashboard?.satisfaction?.averageRating?.toFixed(1) ||
                  "0"}
              </span>
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <=
                      (managerDashboard?.satisfaction?.averageRating || 0)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {formatNumber(managerDashboard?.satisfaction?.totalRatings || 0)}{" "}
              avis
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Produits actifs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {formatNumber(dashboardStats?.products?.active || 0)}
            </div>
            <div className="flex gap-2 mt-1">
              {managerDashboard?.stock?.lowStockCount !== undefined &&
                managerDashboard.stock.lowStockCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                  >
                    {managerDashboard.stock.lowStockCount} stock bas
                  </Badge>
                )}
              {managerDashboard?.stock?.criticalStockCount !== undefined &&
                managerDashboard.stock.criticalStockCount > 0 && (
                  <Badge variant="destructive">
                    {managerDashboard.stock.criticalStockCount} critique
                  </Badge>
                )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Classement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {managerDashboard?.commissions?.total
                  ? formatPrice(managerDashboard.commissions.total)
                  : "-"}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {managerDashboard?.commissions?.lastCommissionPeriod ||
                "Aucune commission"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Évolution des ventes */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Évolution des ventes</CardTitle>
              <CardDescription>
                Chiffre d'affaires sur les {selectedPeriod} derniers jours
              </CardDescription>
            </div>
            <Badge
              variant="secondary"
              className="bg-blue-100 text-blue-700 hover:bg-blue-100"
            >
              {selectedPeriod} jours
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {salesReport && salesReport.length > 0 ? (
            <div className="space-y-3">
              {salesReport
                .slice(-Math.min(14, salesReport.length))
                .map((report, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {new Date(report.date).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </p>
                      <p className="text-xs text-gray-500">
                        {report.orders} commande{report.orders !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">
                        {formatPrice(report.revenue)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatPrice(report.averageOrderValue)} / commande
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-12">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucune donnée de vente disponible pour cette période</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top produits */}
      <Card>
        <CardHeader>
          <CardTitle>Top produits</CardTitle>
          <CardDescription>
            Produits les plus vendus de votre catalogue
          </CardDescription>
        </CardHeader>
        <CardContent>
          {(managerDashboard?.topProducts &&
            managerDashboard.topProducts.length > 0) ||
          (topProducts && topProducts.length > 0) ? (
            <div className="space-y-3">
              {(
                managerDashboard?.topProducts?.slice(0, 5) ||
                topProducts?.slice(0, 5) ||
                []
              ).map((product, index) => (
                <div
                  key={product.id || index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-8 h-8 bg-linear-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold shadow-sm">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {product.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {product.totalSold} vendu
                        {product.totalSold !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">
                      {formatPrice(
                        product.totalSold ||
                          (product as any).price * product.totalSold ||
                          0,
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucun produit vendu pour le moment</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Métriques de conversion et satisfaction */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Entonnoir de conversion</CardTitle>
            <CardDescription>Du panier à la commande</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-gray-400" />
                <span className="text-sm text-gray-600">Paniers</span>
              </div>
              <span className="font-semibold text-gray-900">
                {formatNumber(managerDashboard?.conversion?.totalCarts || 0)}
              </span>
            </div>
            <div className="relative">
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, (managerDashboard?.conversion?.cartToOrderRate || 0) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-xs text-gray-500">Panier</span>
                <span className="text-xs text-gray-500">Commande</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="text-sm text-gray-600">Commandes</span>
              </div>
              <span className="font-semibold text-gray-900">
                {formatNumber(managerDashboard?.conversion?.totalOrders || 0)}
              </span>
            </div>
            <div className="pt-2 border-t border-gray-100">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">
                  Taux de conversion
                </span>
                <Badge
                  variant="secondary"
                  className={
                    managerDashboard?.conversion?.cartToOrderRate &&
                    managerDashboard.conversion.cartToOrderRate > 0.05
                      ? "bg-green-100 text-green-700 hover:bg-green-100"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-100"
                  }
                >
                  {formatPercentage(
                    managerDashboard?.conversion?.cartToOrderRate || 0,
                  )}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Satisfaction client</CardTitle>
            <CardDescription>Avis et notations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm text-gray-600">Note moyenne</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-gray-900">
                  {managerDashboard?.satisfaction?.averageRating?.toFixed(1) ||
                    "0"}
                </span>
                <span className="text-gray-400">/ 5</span>
              </div>
            </div>

            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count =
                  managerDashboard?.satisfaction?.ratingDistribution?.[
                    rating
                  ] || 0;
                const total = managerDashboard?.satisfaction?.totalRatings || 1;
                const percentage = (count / total) * 100;
                return (
                  <div key={rating} className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 w-6">{rating}★</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-linear-to-r from-yellow-400 to-yellow-500 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-10">
                      {formatNumber(count)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-gray-400" />
                <span className="text-xs text-gray-500">Total avis</span>
              </div>
              <span className="text-sm font-medium text-gray-700">
                {formatNumber(
                  managerDashboard?.satisfaction?.totalRatings || 0,
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </ManagerPageShell>
  );
}
