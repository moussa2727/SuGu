"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  Search,
  Filter,
  Plus,
  Edit,
  RefreshCw,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Loader2,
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
import { Input } from "@/src/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { useAnalytics } from "@/src/hooks/useAnalytics";
import { useAuth } from "@/src/hooks/useAuth";
import { useProduct } from "@/src/hooks/useProduct";
import type { Product, StockAlert } from "@/src/types/product";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";
import {
  stockMovementSchema,
  priceUpdateSchema,
  type StockMovementFormData,
  type PriceUpdateFormData,
} from "@/validators/product.validator";

export default function ManagerProductsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const isManager = user?.role === "MANAGER";
  const {
    products,
    total,
    dashboard,
    stockAlerts,
    selectedProduct,
    isLoading,
    error,
    fetchManagerProducts,
    fetchManagerDashboard,
    fetchGlobalStockAlerts,
    fetchProductById,
    updateProduct,
    updateProductPrice,
    toggleProductStatus,
    setSelectedProduct,
    clearError,
  } = useProduct();

  const { fetchManagerDashboard: fetchAnalyticsDashboard } = useAnalytics();

  const [isUpdatingStock, setIsUpdatingStock] = useState(false);
  const [isUpdatingPrice, setIsUpdatingPrice] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    if (isManager && isAuthenticated) {
      fetchManagerProducts();
      fetchManagerDashboard();
      fetchGlobalStockAlerts();
      if (user?.id) {
        fetchAnalyticsDashboard(user.id);
      }
    }
  }, [
    isManager,
    isAuthenticated,
    fetchManagerProducts,
    fetchManagerDashboard,
    fetchGlobalStockAlerts,
    fetchAnalyticsDashboard,
    user?.id,
  ]);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(value);
  };

  const getStatusIcon = (isActive: boolean) => {
    if (isActive) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
    return <AlertCircle className="h-4 w-4 text-red-500" />;
  };

  const getStatusColor = (
    isActive: boolean,
  ): "success" | "destructive" | "secondary" => {
    if (isActive) {
      return "success";
    }
    return "destructive";
  };

  const getStatusLabel = (isActive: boolean) => {
    return isActive ? "Actif" : "Inactif";
  };

  const handleViewProduct = async (productId: string) => {
    await fetchProductById(productId);
  };

  const handleStockUpdate = useCallback(
    async (productId: string, quantity: number) => {
      clearError();
      setIsUpdatingStock(true);

      // Validate with Zod schema
      const stockData: StockMovementFormData = {
        quantity: Math.abs(quantity),
        type: quantity > 0 ? "ADD" : "REMOVE",
        reason: "Manual update from manager dashboard",
      };
      const result = stockMovementSchema.safeParse(stockData);

      if (!result.success) {
        console.error("Validation error:", result.error);
        setIsUpdatingStock(false);
        return;
      }

      await updateProduct({ id: productId, stockQuantity: quantity });
      setIsUpdatingStock(false);

      // Track analytics for stock update
      if (user?.id) {
        await fetchAnalyticsDashboard(user.id);
        await fetchManagerDashboard();
      }
    },
    [
      updateProduct,
      clearError,
      fetchAnalyticsDashboard,
      fetchManagerDashboard,
      user?.id,
    ],
  );

  const handleStatusChange = useCallback(
    async (productId: string, newStatus: boolean) => {
      clearError();
      await toggleProductStatus(
        productId,
        newStatus,
        newStatus ? "Activated by manager" : "Deactivated by manager",
      );

      // Track analytics for status change
      if (user?.id) {
        await fetchAnalyticsDashboard(user.id);
        await fetchManagerDashboard();
      }
    },
    [
      toggleProductStatus,
      clearError,
      fetchAnalyticsDashboard,
      fetchManagerDashboard,
      user?.id,
    ],
  );

  const handlePriceUpdate = useCallback(
    async (productId: string, newPrice: number) => {
      clearError();
      setIsUpdatingPrice(true);

      // Validate with Zod schema
      const priceData: PriceUpdateFormData = {
        price: newPrice,
        reason: "Price update from manager dashboard",
      };
      const result = priceUpdateSchema.safeParse(priceData);

      if (!result.success) {
        console.error("Validation error:", result.error);
        setIsUpdatingPrice(false);
        return;
      }

      await updateProductPrice(productId, priceData);
      setIsUpdatingPrice(false);

      // Track analytics for price update
      if (user?.id) {
        await fetchAnalyticsDashboard(user.id);
        await fetchManagerDashboard();
      }
    },
    [
      updateProductPrice,
      clearError,
      fetchAnalyticsDashboard,
      fetchManagerDashboard,
      user?.id,
    ],
  );

  const filteredProducts =
    products?.filter((product: Product) => {
      const matchesSearch =
        product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.reference?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "ACTIVE" && product.isActive) ||
        (filterStatus === "INACTIVE" && !product.isActive);
      return matchesSearch && matchesStatus;
    }) || [];

  // Vérification d'authentification et rôle
  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Connexion requise
          </h2>
          <p className="text-gray-500 mb-6">
            Connectez-vous pour accéder à vos produits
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

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto" />
          <p className="text-gray-500 mt-4">Chargement de vos produits...</p>
        </div>
      </div>
    );
  }

  return (
    <ManagerPageShell
      title="Mes Produits"
      description="Gérez votre catalogue et surveillez vos stocks"
      accent="blue"
      actions={
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => {
              fetchManagerProducts(true);
              fetchManagerDashboard();
              fetchGlobalStockAlerts();
              if (user?.id) fetchAnalyticsDashboard(user.id);
            }}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Actualiser
          </Button>
          <Button onClick={() => router.push("/manager/products/new")}>
            <Plus className="h-4 w-4 mr-2" />
            Nouveau Produit
          </Button>
        </div>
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

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Produits
            </CardTitle>
            <Package className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{total || 0}</div>
            <p className="text-sm text-gray-600">Catalogue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Actifs
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {products?.filter((p: Product) => p.isActive).length || 0}
            </div>
            <p className="text-sm text-gray-600">En vente</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Stock Faible
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {stockAlerts?.length || 0}
            </div>
            <p className="text-sm text-gray-600">Alertes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Valeur Stock
            </CardTitle>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {dashboard?.summary
                ? formatPrice(dashboard.summary.totalValue)
                : "0 €"}
            </div>
            <p className="text-sm text-gray-600">Total</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Selling Products */}
      {dashboard?.topSelling && dashboard.topSelling.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-green-600">
              Produits Populaires
            </CardTitle>
            <CardDescription>Vos produits les plus vendus</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {dashboard.topSelling
                .slice(0, 5)
                .map((product: Product, index: number) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-3 bg-green-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="font-bold text-green-600">
                        #{index + 1}
                      </span>
                      <div>
                        <p className="font-medium text-gray-900">
                          {product.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          Réf: {product.reference}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">
                        {product.totalSold} vendus
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatPrice(product.price)}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {stockAlerts && stockAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Alertes de Stock</CardTitle>
            <CardDescription>Produits avec stock faible</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stockAlerts
                .slice(0, 5)
                .map((alert: StockAlert, index: number) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-red-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <AlertCircle className="h-4 w-4 text-red-500" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {alert.productName}
                        </p>
                        <p className="text-sm text-gray-600">
                          ID: {alert.productId}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600">
                        {alert.currentStock} unités
                      </p>
                      <p className="text-sm text-gray-500">
                        Seuil: {alert.threshold}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des Produits</CardTitle>
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="ACTIVE">Actifs</SelectItem>
                  <SelectItem value="INACTIVE">Inactifs</SelectItem>
                  <SelectItem value="DRAFT">Brouillons</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredProducts.length > 0 ? (
            <div className="space-y-4">
              {filteredProducts.map((product: Product) => (
                <div
                  key={product.id}
                  className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="font-medium text-gray-900">
                          {product.name}
                        </span>
                        {getStatusIcon(product.isActive)}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        Réf: {product.reference}
                      </p>
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge
                          variant={getStatusColor(product.isActive)}
                          size="sm"
                        >
                          {getStatusLabel(product.isActive)}
                        </Badge>
                        <Badge variant="secondary" size="sm">
                          {product.categoryName || "N/A"}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>Stock: {product.stockQuantity}</span>
                        <span>{formatPrice(product.price)}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewProduct(product.id)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucun produit trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedProduct && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{selectedProduct.name}</CardTitle>
                <CardDescription>
                  Réf: {selectedProduct.reference}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={() => setSelectedProduct(null)}
              >
                Fermer
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Prix</p>
                <p className="font-bold text-lg">
                  {formatPrice(selectedProduct.price)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Stock</p>
                <p className="font-bold text-lg">
                  {selectedProduct.stockQuantity}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Statut</p>
                <Badge variant={getStatusColor(selectedProduct.isActive)}>
                  {getStatusLabel(selectedProduct.isActive)}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-gray-600">Catégorie</p>
                <p className="font-medium">
                  {selectedProduct.categoryName || "N/A"}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={() => handleStatusChange(selectedProduct.id, true)}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Activer"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => handleStatusChange(selectedProduct.id, false)}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Désactiver"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  handleStockUpdate(
                    selectedProduct.id,
                    selectedProduct.stockQuantity + 10,
                  )
                }
                disabled={isUpdatingStock || isLoading}
              >
                {isUpdatingStock ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "+10 Stock"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </ManagerPageShell>
  );
}
