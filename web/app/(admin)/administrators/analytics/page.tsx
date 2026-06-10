"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  ShoppingCart,
  Package,
  DollarSign,
  RefreshCw,
  Download,
  Mail,
  MessageSquare,
  Star,
  Store,
  CheckCircle,
} from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { useAnalytics } from "@/src/hooks/useAnalytics";
import { useAuth } from "@/src/hooks/useAuth";

export default function AnalyticsPage() {
  const { user } = useAuth();
  const {
    dashboardStats,
    salesReport,
    topProducts,
    managerStats,
    fetchDashboardStats,
    fetchSalesReport,
    fetchTopProducts,
    fetchManagerStats,
    clearError,
  } = useAnalytics();

  const [selectedPeriod, setSelectedPeriod] = useState<"7" | "30" | "90">("30");

  useEffect(() => {
    if (user?.role === "ADMIN") {
      fetchDashboardStats();
      fetchSalesReport(30);
      fetchTopProducts(10);
      fetchManagerStats();
    }
  }, [
    user,
    fetchDashboardStats,
    fetchSalesReport,
    fetchTopProducts,
    fetchManagerStats,
  ]);

  const handleRefresh = () => {
    clearError();
    fetchDashboardStats();
    fetchSalesReport(parseInt(selectedPeriod));
    fetchTopProducts(10);
    fetchManagerStats();
  };

  const handlePeriodChange = (period: "7" | "30" | "90") => {
    setSelectedPeriod(period);
    fetchSalesReport(parseInt(period));
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(price);
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600">
            Vue d'ensemble des statistiques et performances de la plateforme
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exporter
          </Button>
        </div>
      </div>

      {/* Dashboard Stats */}
      {dashboardStats && (
        <>
          {/* Users Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Utilisateurs
                </CardTitle>
                <Users className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.users?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total utilisateurs</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Actifs</span>
                    <span className="font-medium">
                      {dashboardStats.users?.active ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Nouveaux ce mois</span>
                    <span className="font-medium text-green-600">
                      +{dashboardStats.users?.newThisMonth ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Taux rétention</span>
                    <span>
                      {formatPercentage(
                        dashboardStats.users?.retentionRate ?? 0,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Taux connexion</span>
                    <span>
                      {formatPercentage(dashboardStats.users?.loginRate ?? 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Commandes
                </CardTitle>
                <ShoppingCart className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.orders?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total commandes</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Aujourd'hui</span>
                    <span>{dashboardStats.orders?.today ?? 0}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Ce mois</span>
                    <span>{dashboardStats.orders?.thisMonth ?? 0}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Panier moyen</span>
                    <span>
                      {formatPrice(
                        dashboardStats.orders?.averageOrderValue ?? 0,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Taux conversion</span>
                    <span>
                      {formatPercentage(
                        dashboardStats.orders?.conversionRate ?? 0,
                      )}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Produits
                </CardTitle>
                <Package className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.products?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total produits</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Actifs</span>
                    <span className="font-medium text-green-600">
                      {dashboardStats.products?.active ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Stock faible</span>
                    <span className="font-medium text-yellow-600">
                      {dashboardStats.products?.lowStock ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Rupture</span>
                    <span className="font-medium text-red-600">
                      {dashboardStats.products?.outOfStock ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Prix moyen</span>
                    <span>
                      {formatPrice(dashboardStats.products?.averagePrice ?? 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Revenue & Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Chiffre d'affaires
                </CardTitle>
                <DollarSign className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {formatPrice(dashboardStats.revenue?.thisMonth ?? 0)}
                </div>
                <p className="text-sm text-gray-600">Ce mois</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Aujourd'hui</span>
                    <span>
                      {formatPrice(dashboardStats.revenue?.today ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Cette année</span>
                    <span>
                      {formatPrice(dashboardStats.revenue?.thisYear ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">En attente</span>
                    <span className="text-yellow-600">
                      {formatPrice(dashboardStats.revenue?.pending ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    {(dashboardStats.revenue?.growthRate ?? 0) >= 0 ? (
                      <TrendingUp className="h-3 w-3 text-green-500" />
                    ) : (
                      <TrendingUp className="h-3 w-3 text-red-500 rotate-180" />
                    )}
                    <span
                      className={`text-xs font-medium ${(dashboardStats.revenue?.growthRate ?? 0) >= 0 ? "text-green-600" : "text-red-600"}`}
                    >
                      {formatPercentage(
                        dashboardStats.revenue?.growthRate ?? 0,
                      )}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Paniers
                </CardTitle>
                <ShoppingCart className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.carts?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total paniers</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Actifs</span>
                    <span className="text-green-600">
                      {dashboardStats.carts?.active ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Abandonnés</span>
                    <span className="text-yellow-600">
                      {dashboardStats.carts?.abandoned ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Conversion</span>
                    <span>
                      {formatPercentage(
                        dashboardStats.carts?.conversionRate ?? 0,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Valeur totale</span>
                    <span>
                      {formatPrice(dashboardStats.carts?.totalValue ?? 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Notifications
                </CardTitle>
                <Mail className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.notifications?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total notifications</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Envoyées</span>
                    <span className="text-green-600">
                      {dashboardStats.notifications?.sent ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">En attente</span>
                    <span className="text-yellow-600">
                      {dashboardStats.notifications?.pending ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Échouées</span>
                    <span className="text-red-600">
                      {dashboardStats.notifications?.failed ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Taux lecture</span>
                    <span>
                      {formatPercentage(
                        dashboardStats.notifications?.readRate ?? 0,
                      )}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Contacts
                </CardTitle>
                <MessageSquare className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.contacts?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total messages</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">En attente</span>
                    <span className="text-yellow-600">
                      {dashboardStats.contacts?.pending ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Répondus</span>
                    <span className="text-green-600">
                      {dashboardStats.contacts?.responded ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Taux réponse</span>
                    <span>
                      {formatPercentage(
                        dashboardStats.contacts?.responseRate ?? 0,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Temps moyen</span>
                    <span>
                      {dashboardStats.contacts?.avgResponseTime ?? 0}h
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reviews & Stock */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Avis
                </CardTitle>
                <Star className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardStats.reviews?.total ?? 0}
                </div>
                <p className="text-sm text-gray-600">Total avis</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Note moyenne</span>
                    <span className="text-yellow-600">
                      {(dashboardStats.reviews?.averageRating ?? 0).toFixed(1)}
                      /5
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Récents</span>
                    <span>{dashboardStats.reviews?.recentCount ?? 0}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">5 étoiles</span>
                    <span>
                      {dashboardStats.reviews?.ratingDistribution?.[5] ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">4 étoiles</span>
                    <span>
                      {dashboardStats.reviews?.ratingDistribution?.[4] ?? 0}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Stock
                </CardTitle>
                <Package className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {formatPrice(dashboardStats.stock?.totalValue ?? 0)}
                </div>
                <p className="text-sm text-gray-600">Valeur totale</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Alertes</span>
                    <span className="text-yellow-600">
                      {dashboardStats.stock?.alertsCount ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Critiques</span>
                    <span className="text-red-600">
                      {dashboardStats.stock?.criticalProducts ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">
                      Mouvements aujourd'hui
                    </span>
                    <span>{dashboardStats.stock?.movementsToday ?? 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Utilisateurs par Rôle
                </CardTitle>
                <Users className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {Object.keys(dashboardStats.users?.byRole ?? {}).length}
                </div>
                <p className="text-sm text-gray-600">Rôles actifs</p>
                <div className="mt-2 space-y-1">
                  {Object.entries(dashboardStats.users?.byRole ?? {}).map(
                    ([role, count]) => (
                      <div key={role} className="flex justify-between text-xs">
                        <span className="text-gray-500">{role}</span>
                        <span className="font-medium">{count as number}</span>
                      </div>
                    ),
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Top Catégories
                </CardTitle>
                <Package className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {
                    Object.keys(dashboardStats.products?.topCategories ?? {})
                      .length
                  }
                </div>
                <p className="text-sm text-gray-600">Catégories actives</p>
                <div className="mt-2 space-y-1">
                  {Object.entries(dashboardStats.products?.topCategories ?? {})
                    .slice(0, 3)
                    .map(([category, count]) => (
                      <div
                        key={category}
                        className="flex justify-between text-xs"
                      >
                        <span className="text-gray-500">{category}</span>
                        <span className="font-medium">{count as number}</span>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Sales Report */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Rapport de Ventes</CardTitle>
              <CardDescription>
                Évolution des ventes sur la période sélectionnée
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Badge
                variant={selectedPeriod === "7" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => handlePeriodChange("7")}
              >
                7 jours
              </Badge>
              <Badge
                variant={selectedPeriod === "30" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => handlePeriodChange("30")}
              >
                30 jours
              </Badge>
              <Badge
                variant={selectedPeriod === "90" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => handlePeriodChange("90")}
              >
                90 jours
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {salesReport.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucune donnée de vente disponible</p>
            </div>
          ) : (
            <div className="space-y-4">
              {salesReport.map((report, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-24 text-sm text-gray-600">
                      {new Date(report.date).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                      })}
                    </div>
                    <div className="text-sm text-gray-600">
                      {report.orders} commandes
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-gray-900">
                      {formatPrice(report.revenue)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Panier moyen: {formatPrice(report.averageOrderValue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Products */}
      <Card>
        <CardHeader>
          <CardTitle>Top Produits</CardTitle>
          <CardDescription>Produits les plus vendus</CardDescription>
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucun produit disponible</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {product.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {product.companyName || "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-gray-900">
                      {product.totalSold} vendus
                    </div>
                    <div className="flex items-center space-x-1 text-xs text-gray-500">
                      <Star className="h-3 w-3 text-yellow-500" />
                      <span>{product.averageRating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manager Stats (Admin Only) */}
      <Card>
        <CardHeader>
          <CardTitle>Statistiques des Managers</CardTitle>
          <CardDescription>
            Performance des gestionnaires de la plateforme
          </CardDescription>
        </CardHeader>
        <CardContent>
          {managerStats.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <Store className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucun manager disponible</p>
            </div>
          ) : (
            <div className="space-y-3">
              {managerStats.map((manager) => (
                <div
                  key={manager.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Store className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {manager.companyName}
                      </p>
                      <div className="flex items-center space-x-2 mt-1">
                        {manager.isVerified && (
                          <CheckCircle className="h-3 w-3 text-green-500" />
                        )}
                        <span className="text-sm text-gray-500">
                          {manager.totalProducts} produits (
                          {manager.activeProducts} actifs)
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-gray-900">
                      {formatPrice(manager.totalSales)}
                    </div>
                    <p className="text-xs text-gray-500">Ventes totales</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
