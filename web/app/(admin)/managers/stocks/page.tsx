'use client';

import { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Minus,
  RefreshCw,
  AlertTriangle,
  Search,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { useProducts } from '@/src/hooks/useProducts';
import { useStock } from '@/src/hooks/useStock';
import { useAuthStore } from '@/src/stores/authStore';
import { StockMovementType } from '@/src/types/stock.types';

export default function ManagerStocksPage() {
  const { user } = useAuthStore();
  const isManager = user?.role === 'MANAGER';

  const {
    movements,
    alerts,
    stats,
    isLoading,
    canManageStock,
    addStock,
    removeStock,
    adjustStock,
    fetchMovementHistory,
    fetchStockAlerts,
    fetchStockStats,
    clearError,
  } = useStock();

  const { myProducts, getMyProducts } = useProducts();

  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [stockAmount, setStockAmount] = useState<number>(0);
  const [reason, setReason] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'movements' | 'alerts' | 'stats'>(
    'movements'
  );
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isManager) {
      getMyProducts({ page: 1, limit: 100 });
      fetchMovementHistory({ page: 1, limit: 20 });
      fetchStockAlerts({ page: 1, limit: 20 });
      fetchStockStats();
    }
  }, [
    isManager,
    getMyProducts,
    fetchMovementHistory,
    fetchStockAlerts,
    fetchStockStats,
  ]);

  const handleAddStock = async () => {
    if (!selectedProduct || stockAmount <= 0) return;

    setIsProcessing(true);
    const result = await addStock(selectedProduct, {
      quantity: stockAmount,
      reason: reason || 'Ajout manuel',
      type: StockMovementType.ADD,
    });
    setIsProcessing(false);

    if (result.success) {
      setStockAmount(0);
      setReason('');
      fetchMovementHistory({ page: 1, limit: 20 });
      fetchStockStats();
    } else {
      alert(result.error);
    }
  };

  const handleRemoveStock = async () => {
    if (!selectedProduct || stockAmount <= 0) return;

    setIsProcessing(true);
    const result = await removeStock(selectedProduct, {
      quantity: stockAmount,
      reason: reason || 'Retrait manuel',
      type: StockMovementType.REMOVE,
    });
    setIsProcessing(false);

    if (result.success) {
      setStockAmount(0);
      setReason('');
      fetchMovementHistory({ page: 1, limit: 20 });
      fetchStockStats();
    } else {
      alert(result.error);
    }
  };

  const handleAdjustStock = async () => {
    if (!selectedProduct) return;

    setIsProcessing(true);
    const result = await adjustStock(selectedProduct, {
      newQuantity: stockAmount,
      reason: reason || 'Ajustement manuel',
    });
    setIsProcessing(false);

    if (result.success) {
      setStockAmount(0);
      setReason('');
      fetchMovementHistory({ page: 1, limit: 20 });
      fetchStockStats();
    } else {
      alert(result.error);
    }
  };

  if (!isManager) {
    return (
      <div className='flex items-center justify-center h-96'>
        <div className='text-center text-gray-500'>
          <AlertTriangle className='h-12 w-12 mx-auto mb-4 text-gray-300' />
          <p>Acces reserve aux gestionnaires</p>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Gestion du Stock</h1>
          <p className='text-gray-600'>Gerez le stock de vos produits</p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
          <Card className='p-4'>
            <div className='flex items-center gap-2'>
              <Package className='h-5 w-5 text-gray-400' />
              <div>
                <p className='text-sm text-gray-500'>Total produits</p>
                <p className='text-2xl font-bold text-gray-900'>
                  {stats.totalProducts || 0}
                </p>
              </div>
            </div>
          </Card>
          <Card className='p-4'>
            <div className='flex items-center gap-2'>
              <TrendingUp className='h-5 w-5 text-green-500' />
              <div>
                <p className='text-sm text-gray-500'>Mouvements</p>
                <p className='text-2xl font-bold text-gray-900'>
                  {stats.totalMovements || 0}
                </p>
              </div>
            </div>
          </Card>
          <Card className='p-4'>
            <div className='flex items-center gap-2'>
              <AlertTriangle className='h-5 w-5 text-orange-500' />
              <div>
                <p className='text-sm text-gray-500'>Stock faible</p>
                <p className='text-2xl font-bold text-gray-900'>
                  {stats.lowStockProducts || 0}
                </p>
              </div>
            </div>
          </Card>
          <Card className='p-4'>
            <div className='flex items-center gap-2'>
              <AlertTriangle className='h-5 w-5 text-red-500' />
              <div>
                <p className='text-sm text-gray-500'>Rupture</p>
                <p className='text-2xl font-bold text-gray-900'>
                  {stats.outOfStockProducts || 0}
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Stock Management */}
      <Card className='p-6'>
        <h2 className='text-lg font-semibold text-gray-900 mb-4'>
          Mouvement de Stock
        </h2>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='product'>Produit</Label>
            <select
              id='product'
              value={selectedProduct}
              onChange={e => setSelectedProduct(e.target.value)}
              className='w-full px-3 py-2 border border-gray-300 rounded-md'
            >
              <option value=''>Selectionner un produit</option>
              {myProducts?.map(product => (
                <option key={product.id} value={product.id}>
                  {product.name} (Stock: {product.stockQuantity || 0})
                </option>
              ))}
            </select>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='amount'>Quantite</Label>
            <Input
              id='amount'
              type='number'
              value={stockAmount}
              onChange={e => setStockAmount(parseInt(e.target.value) || 0)}
              min='0'
            />
          </div>
          <div className='space-y-2 md:col-span-2'>
            <Label htmlFor='reason'>Raison</Label>
            <Input
              id='reason'
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder='Raison du mouvement...'
            />
          </div>
        </div>
        <div className='flex gap-2 mt-4'>
          <Button
            onClick={handleAddStock}
            disabled={isProcessing || !selectedProduct || stockAmount <= 0}
          >
            <Plus className='h-4 w-4 mr-2' />
            Ajouter
          </Button>
          <Button
            onClick={handleRemoveStock}
            disabled={isProcessing || !selectedProduct || stockAmount <= 0}
            variant='outline'
          >
            <Minus className='h-4 w-4 mr-2' />
            Retirer
          </Button>
          <Button
            onClick={handleAdjustStock}
            disabled={isProcessing || !selectedProduct}
            variant='secondary'
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Ajuster
          </Button>
        </div>
      </Card>

      {/* Tabs */}
      <div className='flex gap-2 border-b'>
        <Button
          variant={activeTab === 'movements' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('movements')}
        >
          Historique
        </Button>
        <Button
          variant={activeTab === 'alerts' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('alerts')}
        >
          Alertes
        </Button>
      </div>

      {/* Movements */}
      {activeTab === 'movements' && (
        <Card className='p-6'>
          <h2 className='text-lg font-semibold text-gray-900 mb-4'>
            Historique des Mouvements
          </h2>
          <div className='space-y-2'>
            {movements?.length === 0 ? (
              <p className='text-gray-500 text-center py-8'>
                Aucun mouvement de stock
              </p>
            ) : (
              movements?.map(movement => (
                <div
                  key={movement.id}
                  className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
                >
                  <div>
                    <p className='font-medium text-gray-900'>
                      {movement.product?.name || 'Produit inconnu'}
                    </p>
                    <p className='text-sm text-gray-500'>{movement.reason}</p>
                  </div>
                  <div className='text-right'>
                    <Badge
                      variant={
                        movement.type === 'ADD' ? 'default' : 'destructive'
                      }
                    >
                      {movement.type === 'ADD' ? '+' : '-'}
                      {movement.quantity}
                    </Badge>
                    <p className='text-xs text-gray-500 mt-1'>
                      {new Date(movement.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* Alerts */}
      {activeTab === 'alerts' && (
        <Card className='p-6'>
          <h2 className='text-lg font-semibold text-gray-900 mb-4'>
            Alertes de Stock
          </h2>
          <div className='space-y-2'>
            {alerts?.length === 0 ? (
              <p className='text-gray-500 text-center py-8'>
                Aucune alerte de stock
              </p>
            ) : (
              alerts?.map(alert => (
                <div
                  key={alert.id}
                  className='flex items-center justify-between p-3 bg-orange-50 rounded-lg'
                >
                  <div className='flex items-center gap-2'>
                    <AlertTriangle className='h-5 w-5 text-orange-500' />
                    <div>
                      <p className='font-medium text-gray-900'>
                        {alert.product?.name || 'Produit inconnu'}
                      </p>
                      <p className='text-sm text-gray-500'>
                        Stock actuel: {alert.currentStock}
                      </p>
                    </div>
                  </div>
                  <Badge variant={alert.isResolved ? 'default' : 'destructive'}>
                    {alert.isResolved ? 'Resolu' : 'En attente'}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
