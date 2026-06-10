"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Package,
  Search,
  Filter,
  Download,
  Plus,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Trash2,
  RefreshCw,
  DollarSign,
} from "lucide-react";
import ConfirmModal from "@/src/components/shared/confirm-modal";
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
import { useAuth } from "@/src/hooks/useAuth";
import { useProduct } from "@/src/hooks/useProduct";
import type { Product, ProductQueryParams } from "@/src/types/product";

export default function ProductsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const {
    products,
    total,
    fetchProducts,
    toggleProductStatus,
    hardDeleteProduct,
    clearError,
  } = useProduct();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [filterStock, setFilterStock] = useState<"all" | "low" | "out">("all");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [productToToggle, setProductToToggle] = useState<Product | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 10;

  // Charger les produits
  const loadProducts = useCallback(() => {
    const params: ProductQueryParams = {
      page: currentPage,
      limit: PAGE_LIMIT,
    };
    if (searchTerm) params.search = searchTerm;
    if (filterStatus !== "all") params.isActive = filterStatus === "active";
    if (filterStock === "low") params.lowStock = true;
    fetchProducts(params);
  }, [currentPage, searchTerm, filterStatus, filterStock, fetchProducts]);

  useEffect(() => {
    if (isAdmin) {
      loadProducts();
    }
  }, [isAdmin, loadProducts]);

  // Statistiques
  const getProductStats = () => {
    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.isActive).length;
    const inactiveProducts = totalProducts - activeProducts;
    const lowStockProducts = products.filter((p) => p.hasLowStock).length;
    const outOfStockProducts = products.filter((p) => p.isOutOfStock).length;
    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0,
    );
    const totalSold = products.reduce((sum, p) => sum + p.totalSold, 0);

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockProducts,
      outOfStockProducts,
      totalValue,
      totalSold,
    };
  };

  const stats = getProductStats();
  const totalPages = Math.ceil(total / PAGE_LIMIT);

  const handleRefresh = () => {
    clearError();
    loadProducts();
  };

  const handleDeleteClick = (productId: string) => {
    setProductToDelete(productId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (productToDelete && isAdmin) {
      const success = await hardDeleteProduct(productToDelete);
      if (success) {
        setSelectedProduct(null);
        loadProducts();
      }
    }
    setShowDeleteConfirm(false);
    setProductToDelete(null);
  };

  const handleStatusClick = (product: Product) => {
    setProductToToggle(product);
    setShowStatusConfirm(true);
  };

  const handleConfirmStatus = async () => {
    if (productToToggle && isAdmin) {
      const updatedProduct = await toggleProductStatus(
        productToToggle.id,
        !productToToggle.isActive,
        productToToggle.isActive ? "Désactivé par admin" : "Activé par admin",
      );
      if (updatedProduct) {
        if (selectedProduct?.id === productToToggle.id) {
          setSelectedProduct(updatedProduct);
        }
        loadProducts();
      }
    }
    setShowStatusConfirm(false);
    setProductToToggle(null);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(price);
  };

  const formatDate = (dateString: string | Date) => {
    const d =
      typeof dateString === "string" ? new Date(dateString) : dateString;
    return d.toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Produits</h1>
          <p className="text-gray-600">
            Gérez tous les produits de la plateforme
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
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nouveau Produit
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <StatCard
          title="Total Produits"
          value={stats.totalProducts}
          icon={Package}
          color="indigo"
        />
        <StatCard
          title="Actifs"
          value={stats.activeProducts}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Stock Faible"
          value={stats.lowStockProducts}
          icon={AlertTriangle}
          color="orange"
        />
        <StatCard
          title="Rupture"
          value={stats.outOfStockProducts}
          icon={XCircle}
          color="red"
        />
        <StatCard
          title="Valeur Totale"
          value={formatPrice(stats.totalValue)}
          icon={DollarSign}
          color="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Tous les Produits</CardTitle>
              <Badge
                variant={stats.activeProducts > 0 ? "default" : "secondary"}
              >
                {stats.activeProducts} actifs
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher un produit..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={filterStatus}
                  onValueChange={(value: "all" | "active" | "inactive") =>
                    setFilterStatus(value)
                  }
                >
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="active">Actifs</SelectItem>
                    <SelectItem value="inactive">Inactifs</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={filterStock}
                  onValueChange={(value: "all" | "low" | "out") =>
                    setFilterStock(value)
                  }
                >
                  <SelectTrigger>
                    <Package className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Stock" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les stocks</SelectItem>
                    <SelectItem value="low">Stock faible</SelectItem>
                    <SelectItem value="out">Rupture</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Products List */}
            <div className="max-h-125 overflow-y-auto">
              {products.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Aucun produit trouvé</p>
                </div>
              ) : (
                products.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => setSelectedProduct(product)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedProduct?.id === product.id
                        ? "bg-indigo-50 border-indigo-200"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center overflow-hidden">
                        {product.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.photoUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="h-5 w-5 text-indigo-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {product.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {product.reference || "Sans référence"}
                        </p>
                      </div>
                      {product.isActive ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={product.isActive ? "default" : "secondary"}
                          size="sm"
                        >
                          {product.isActive ? "Actif" : "Inactif"}
                        </Badge>
                        {product.hasLowStock && (
                          <Badge variant="warning" size="sm">
                            Stock faible
                          </Badge>
                        )}
                        {product.isOutOfStock && (
                          <Badge variant="destructive" size="sm">
                            Rupture
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 border-t flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Page {currentPage} sur {totalPages}
                </p>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product Detail */}
        <Card className="lg:col-span-2">
          {selectedProduct ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-indigo-100 rounded-xl flex items-center justify-center overflow-hidden">
                      {selectedProduct.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedProduct.photoUrl}
                          alt={selectedProduct.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="h-8 w-8 text-indigo-600" />
                      )}
                    </div>
                    <div>
                      <CardTitle>{selectedProduct.name}</CardTitle>
                      <CardDescription>
                        {selectedProduct.reference || "Sans référence"}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(selectedProduct.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Status and Price */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-2">
                      Statut du Produit
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {selectedProduct.isActive ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500" />
                        )}
                        <Badge
                          variant={
                            selectedProduct.isActive ? "default" : "secondary"
                          }
                        >
                          {selectedProduct.isActive ? "Actif" : "Inactif"}
                        </Badge>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusClick(selectedProduct)}
                      >
                        {selectedProduct.isActive ? (
                          <>Désactiver</>
                        ) : (
                          <>Activer</>
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-2">Prix et Ventes</p>
                    <div className="flex items-center space-x-4">
                      <div>
                        <p className="text-xl font-bold text-gray-900">
                          {formatPrice(selectedProduct.price)}
                        </p>
                        <p className="text-xs text-gray-500">Prix unitaire</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-green-600">
                          {selectedProduct.totalSold}
                        </p>
                        <p className="text-xs text-gray-500">Vendus</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stock Information */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">
                    Informations de Stock
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Quantité</p>
                      <p className="font-medium">
                        {selectedProduct.stockQuantity}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Seuil d'alerte</p>
                      <p className="font-medium">
                        {selectedProduct.lowStockThreshold}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">État</p>
                      <p
                        className={`font-medium ${
                          selectedProduct.isOutOfStock
                            ? "text-red-600"
                            : selectedProduct.hasLowStock
                              ? "text-orange-600"
                              : "text-green-600"
                        }`}
                      >
                        {selectedProduct.isOutOfStock
                          ? "Rupture"
                          : selectedProduct.hasLowStock
                            ? "Stock faible"
                            : "OK"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Product Details */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">
                    Détails du Produit
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Slug</p>
                      <p className="font-medium">{selectedProduct.slug}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Note moyenne</p>
                      <p className="font-medium">
                        {selectedProduct.averageRating.toFixed(1)} / 5
                      </p>
                    </div>
                    {selectedProduct.categoryName && (
                      <div>
                        <p className="text-sm text-gray-500">Catégorie</p>
                        <p className="font-medium">
                          {selectedProduct.categoryName}
                        </p>
                      </div>
                    )}
                    {selectedProduct.managerName && (
                      <div>
                        <p className="text-sm text-gray-500">Gestionnaire</p>
                        <p className="font-medium">
                          {selectedProduct.managerName}
                        </p>
                      </div>
                    )}
                    {selectedProduct.description && (
                      <div className="md:col-span-2">
                        <p className="text-sm text-gray-500">Description</p>
                        <p className="font-medium">
                          {selectedProduct.description}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Dates */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">Dates</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Date de création</p>
                      <p className="font-medium">
                        {formatDate(selectedProduct.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">
                        Dernière mise à jour
                      </p>
                      <p className="font-medium">
                        {formatDate(selectedProduct.updatedAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Activé le</p>
                      <p className="font-medium">
                        {formatDate(selectedProduct.activatedAt)}
                      </p>
                    </div>
                    {selectedProduct.deactivatedAt && (
                      <div>
                        <p className="text-sm text-gray-500">Désactivé le</p>
                        <p className="font-medium">
                          {formatDate(selectedProduct.deactivatedAt)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Sélectionnez un produit pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Supprimer le produit"
        message="Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible."
        confirmLabel="Oui, supprimer"
        cancelLabel="Non, annuler"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setProductToDelete(null);
        }}
      />

      {/* Status Confirmation Modal */}
      <ConfirmModal
        isOpen={showStatusConfirm}
        title={
          productToToggle?.isActive
            ? "Désactiver le produit"
            : "Activer le produit"
        }
        message={
          productToToggle?.isActive
            ? "Êtes-vous sûr de vouloir désactiver ce produit ? Il ne sera plus visible pour les clients."
            : "Êtes-vous sûr de vouloir activer ce produit ? Il sera visible pour les clients."
        }
        confirmLabel={
          productToToggle?.isActive ? "Oui, désactiver" : "Oui, activer"
        }
        cancelLabel="Non, annuler"
        variant={productToToggle?.isActive ? "danger" : "info"}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          setShowStatusConfirm(false);
          setProductToToggle(null);
        }}
      />
    </div>
  );
}

// Composant StatCard interne
function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: "text-indigo-600 bg-indigo-100",
    green: "text-green-600 bg-green-100",
    orange: "text-orange-600 bg-orange-100",
    red: "text-red-600 bg-red-100",
    emerald: "text-emerald-600 bg-emerald-100",
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">
          {title}
        </CardTitle>
        <div className={`rounded-lg ${colorClasses[color]} p-2`}>
          <Icon className={`h-4 w-4 text-${color}-600`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
      </CardContent>
    </Card>
  );
}
