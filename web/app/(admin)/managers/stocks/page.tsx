"use client";

import { useState, useEffect } from "react";
import { Package, RefreshCw, AlertTriangle } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Card } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useAuth } from "@/src/hooks/useAuth";
import { useProduct } from "@/src/hooks/useProduct";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";
import type { Product, StockAlert } from "@/src/types/product";

export default function ManagerStocksPage() {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";

  const {
    products,
    stockAlerts,
    fetchManagerProducts,
    fetchGlobalStockAlerts,
    updateProduct,
  } = useProduct();

  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [stockAmount, setStockAmount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isManager) {
      fetchManagerProducts();
      fetchGlobalStockAlerts();
    }
  }, [isManager, fetchManagerProducts, fetchGlobalStockAlerts]);

  const handleStockUpdate = async () => {
    if (!selectedProduct || stockAmount < 0) return;

    setIsProcessing(true);
    await updateProduct({ id: selectedProduct, stockQuantity: stockAmount });
    setIsProcessing(false);
    setStockAmount(0);
    fetchManagerProducts();
    fetchGlobalStockAlerts();
  };

  return (
    <ManagerPageShell
      title="Gestion du Stock"
      description="Surveillez les niveaux de stock et mettez à jour les quantités rapidement"
      accent="red"
      actions={
        <Button
          variant="outline"
          onClick={() => {
            fetchManagerProducts();
            fetchGlobalStockAlerts();
          }}
          disabled={isProcessing}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Actualiser
        </Button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Total produits</p>
              <p className="text-2xl font-bold text-gray-900">
                {products?.length || 0}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            <div>
              <p className="text-sm text-gray-500">Stock faible</p>
              <p className="text-2xl font-bold text-gray-900">
                {stockAlerts?.length || 0}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Stock Management */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Mise à jour du Stock
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="product">Produit</Label>
            <select
              id="product"
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">Sélectionner un produit</option>
              {products?.map((product: Product) => (
                <option key={product.id} value={product.id}>
                  {product.name} (Stock: {product.stockQuantity || 0})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Quantité</Label>
            <Input
              id="amount"
              type="number"
              value={stockAmount}
              onChange={(e) => setStockAmount(parseInt(e.target.value) || 0)}
              min="0"
            />
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Button
            onClick={handleStockUpdate}
            disabled={isProcessing || !selectedProduct || stockAmount < 0}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Mettre à jour
          </Button>
        </div>
      </Card>

      {/* Alerts */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Alertes de Stock
        </h2>
        <div className="space-y-2">
          {stockAlerts?.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              Aucune alerte de stock
            </p>
          ) : (
            stockAlerts?.map((alert: StockAlert, index: number) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-orange-50 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                  <div>
                    <p className="font-medium text-gray-900">
                      {alert.productName}
                    </p>
                    <p className="text-sm text-gray-500">
                      Stock actuel: {alert.currentStock}
                    </p>
                  </div>
                </div>
                <Badge variant="destructive">Seuil: {alert.threshold}</Badge>
              </div>
            ))
          )}
        </div>
      </Card>
    </ManagerPageShell>
  );
}
