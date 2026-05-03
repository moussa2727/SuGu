'use client';

import { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useProducts } from '@/src/hooks/useProducts';

export default function ManagerProductsPage() {
  const {
    myProducts,
    myProductsTotal,
    managerSummary,
    stockAlerts,
    selectedProduct,
    isLoading,
    isManager,
    getMyProducts,
    getManagerDashboard,
    getManagerStats,
    getManagerAlerts,
    getProduct,
    updateStock,
    updateProductStatus,
    setSelectedProduct,
  } = useProducts();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    if (isManager) {
      getMyProducts({ page, limit });
      getManagerDashboard();
      getManagerStats();
      getManagerAlerts();
    }
  }, [
    isManager,
    page,
    limit,
    getMyProducts,
    getManagerDashboard,
    getManagerStats,
    getManagerAlerts,
  ]);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  const getStatusIcon = (isActive: boolean) => {
    if (isActive) {
      return <CheckCircle className='h-4 w-4 text-green-500' />;
    }
    return <AlertCircle className='h-4 w-4 text-red-500' />;
  };

  const getStatusColor = (
    isActive: boolean
  ): 'success' | 'destructive' | 'secondary' => {
    if (isActive) {
      return 'success';
    }
    return 'destructive';
  };

  const getStatusLabel = (isActive: boolean) => {
    return isActive ? 'Actif' : 'Inactif';
  };

  const handleViewProduct = async (productId: string) => {
    await getProduct(productId);
  };

  const handleStockUpdate = async (productId: string, newStock: number) => {
    await updateStock(productId, { quantity: newStock });
  };

  const handleStatusChange = async (productId: string, newStatus: boolean) => {
    await updateProductStatus(productId, { isActive: newStatus });
  };

  if (isLoading && !myProducts) {
    return <AdministratorsLoader />;
  }

  if (!isManager) {
    return (
      <div className='flex items-center justify-center h-96'>
        <div className='text-center text-gray-500'>
          <AlertCircle className='h-12 w-12 mx-auto mb-4 text-gray-300' />
          <p>Accès réservé aux gestionnaires</p>
        </div>
      </div>
    );
  }

  const filteredProducts =
    myProducts?.filter(product => {
      const matchesSearch =
        product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.reference?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'ACTIVE' && product.isActive) ||
        (filterStatus === 'INACTIVE' && !product.isActive);
      return matchesSearch && matchesStatus;
    }) || [];

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Mes Produits</h1>
          <p className='text-gray-600'>Gérez votre catalogue de produits</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button
            variant='outline'
            onClick={() => getMyProducts({ page, limit })}
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
          <Button>
            <Plus className='h-4 w-4 mr-2' />
            Nouveau Produit
          </Button>
        </div>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Produits
            </CardTitle>
            <Package className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {myProductsTotal || 0}
            </div>
            <p className='text-sm text-gray-600'>Catalogue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Actifs
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {myProducts?.filter(p => p.isActive).length || 0}
            </div>
            <p className='text-sm text-gray-600'>En vente</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Stock Faible
            </CardTitle>
            <AlertCircle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {stockAlerts?.length || 0}
            </div>
            <p className='text-sm text-gray-600'>Alertes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Valeur Stock
            </CardTitle>
            <DollarSign className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {managerSummary ? formatPrice(managerSummary.totalValue) : '0 €'}
            </div>
            <p className='text-sm text-gray-600'>Total</p>
          </CardContent>
        </Card>
      </div>

      {stockAlerts && stockAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className='text-red-600'>Alertes de Stock</CardTitle>
            <CardDescription>Produits avec stock faible</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='space-y-2'>
              {stockAlerts.slice(0, 5).map((alert, index) => (
                <div
                  key={index}
                  className='flex items-center justify-between p-3 bg-red-50 rounded-lg'
                >
                  <div className='flex items-center space-x-3'>
                    <AlertCircle className='h-4 w-4 text-red-500' />
                    <div>
                      <p className='font-medium text-gray-900'>
                        {alert.productName}
                      </p>
                      <p className='text-sm text-gray-600'>
                        ID: {alert.productId}
                      </p>
                    </div>
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-red-600'>
                      {alert.currentStock} unités
                    </p>
                    <p className='text-sm text-gray-500'>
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
          <div className='flex items-center justify-between'>
            <CardTitle>Liste des Produits</CardTitle>
            <div className='flex items-center space-x-2'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10 w-64'
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className='w-40'>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous</SelectItem>
                  <SelectItem value='ACTIVE'>Actifs</SelectItem>
                  <SelectItem value='INACTIVE'>Inactifs</SelectItem>
                  <SelectItem value='DRAFT'>Brouillons</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredProducts.length > 0 ? (
            <div className='space-y-4'>
              {filteredProducts.map(product => (
                <div
                  key={product.id}
                  className='p-4 border rounded-lg hover:bg-gray-50 transition-colors'
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-3 mb-2'>
                        <span className='font-medium text-gray-900'>
                          {product.name}
                        </span>
                        {getStatusIcon(product.isActive)}
                      </div>
                      <p className='text-sm text-gray-600 mb-2'>
                        Réf: {product.reference}
                      </p>
                      <div className='flex items-center space-x-2 mb-2'>
                        <Badge
                          variant={getStatusColor(product.isActive)}
                          size='sm'
                        >
                          {getStatusLabel(product.isActive)}
                        </Badge>
                        <Badge variant='secondary' size='sm'>
                          {product.categoryName || 'N/A'}
                        </Badge>
                      </div>
                      <div className='flex items-center space-x-4 text-sm text-gray-500'>
                        <span>Stock: {product.stockQuantity}</span>
                        <span>{formatPrice(product.price)}</span>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleViewProduct(product.id)}
                      >
                        <Edit className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <Package className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun produit trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedProduct && (
        <Card>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <div>
                <CardTitle>{selectedProduct.name}</CardTitle>
                <CardDescription>
                  Réf: {selectedProduct.reference}
                </CardDescription>
              </div>
              <Button
                variant='outline'
                onClick={() => setSelectedProduct(null)}
              >
                Fermer
              </Button>
            </div>
          </CardHeader>
          <CardContent className='space-y-6'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <p className='text-sm text-gray-600'>Prix</p>
                <p className='font-bold text-lg'>
                  {formatPrice(selectedProduct.price)}
                </p>
              </div>
              <div>
                <p className='text-sm text-gray-600'>Stock</p>
                <p className='font-bold text-lg'>
                  {selectedProduct.stockQuantity}
                </p>
              </div>
              <div>
                <p className='text-sm text-gray-600'>Statut</p>
                <Badge variant={getStatusColor(selectedProduct.isActive)}>
                  {getStatusLabel(selectedProduct.isActive)}
                </Badge>
              </div>
              <div>
                <p className='text-sm text-gray-600'>Catégorie</p>
                <p className='font-medium'>
                  {selectedProduct.categoryName || 'N/A'}
                </p>
              </div>
            </div>

            <div className='flex items-center space-x-3'>
              <Button
                variant='outline'
                onClick={() => handleStatusChange(selectedProduct.id, true)}
              >
                Activer
              </Button>
              <Button
                variant='outline'
                onClick={() => handleStatusChange(selectedProduct.id, false)}
              >
                Désactiver
              </Button>
              <Button
                variant='outline'
                onClick={() =>
                  handleStockUpdate(
                    selectedProduct.id,
                    selectedProduct.stockQuantity + 10
                  )
                }
              >
                +10 Stock
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
