'use client';

import { useState, useEffect } from 'react';
import {
  Package,
  Search,
  Filter,
  Eye,
  Download,
  Plus,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Settings,
  Edit,
  Trash2,
  RefreshCw,
  DollarSign,
  Star,
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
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
import { ProductResponse } from '@/src/types/products.types';

export default function ProductsPage() {
  const {
    products,
    page,
    limit,
    totalPages,
    isLoading,
    isAdmin,
    fetchProducts,
    updateProductStatus,
    deleteProduct,
    clearError,
  } = useProducts();

  const [selectedProduct, setSelectedProduct] =
    useState<ProductResponse | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'active' | 'inactive'
  >('all');
  const [filterStock, setFilterStock] = useState<'all' | 'low' | 'out'>('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [productToToggle, setProductToToggle] =
    useState<ProductResponse | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 10;

  // Fetch products on mount and when filters change
  useEffect(() => {
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterStatus !== 'all') query.isActive = filterStatus === 'active';
    if (filterStock === 'low') query.lowStock = true;
    if (filterStock === 'out') query.isOutOfStock = true;
    fetchProducts(query);
  }, [currentPage, searchTerm, filterStatus, filterStock, fetchProducts]);

  // Get product stats
  const getProductStats = () => {
    const totalProducts = products.length;
    const activeProducts = products.filter(p => p.isActive).length;
    const inactiveProducts = totalProducts - activeProducts;
    const lowStockProducts = products.filter(p => p.hasLowStock).length;
    const outOfStockProducts = products.filter(p => p.isOutOfStock).length;
    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0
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

  const {
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    outOfStockProducts,
    totalValue,
    totalSold,
  } = getProductStats();

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    fetchProducts({ page: newPage, limit });
  };

  // Handle refresh
  const handleRefresh = () => {
    clearError();
    fetchProducts({ page, limit });
  };

  // Handle delete
  const handleDeleteClick = (productId: string) => {
    setProductToDelete(productId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (productToDelete && isAdmin) {
      const result = await deleteProduct(productToDelete);
      if (result.error) {
        console.error('Delete error:', result.error);
      } else {
        setSelectedProduct(null);
      }
    }
    setShowDeleteConfirm(false);
    setProductToDelete(null);
  };

  // Handle status toggle
  const handleStatusClick = (product: ProductResponse) => {
    setProductToToggle(product);
    setShowStatusConfirm(true);
  };

  const handleConfirmStatus = async () => {
    if (productToToggle && isAdmin) {
      const result = await updateProductStatus(productToToggle.id, {
        isActive: !productToToggle.isActive,
      });
      if (result.error) {
        console.error('Status error:', result.error);
      } else if (result.data) {
        setSelectedProduct(result.data);
      }
    }
    setShowStatusConfirm(false);
    setProductToToggle(null);
  };

  // Format price
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(price);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Show loader while fetching
  if (isLoading && products.length === 0) {
    return <AdministratorsLoader />;
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Produits</h1>
          <p className='text-gray-600'>
            Gérez tous les produits de la plateforme
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
          <Button variant='outline'>
            <Download className='h-4 w-4 mr-2' />
            Exporter
          </Button>
          <Button>
            <Plus className='h-4 w-4 mr-2' />
            Nouveau Produit
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-5 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Produits
            </CardTitle>
            <Package className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {totalProducts}
            </div>
            <p className='text-sm text-gray-600'>Tous les produits</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Actifs
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-green-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {activeProducts}
            </div>
            <p className='text-sm text-gray-600'>Produits actifs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Stock Faible
            </CardTitle>
            <AlertTriangle className='h-4 w-4 text-orange-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {lowStockProducts}
            </div>
            <p className='text-sm text-gray-600'>Alertes stock</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Rupture
            </CardTitle>
            <XCircle className='h-4 w-4 text-red-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {outOfStockProducts}
            </div>
            <p className='text-sm text-gray-600'>Hors stock</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Valeur Totale
            </CardTitle>
            <DollarSign className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {formatPrice(totalValue)}
            </div>
            <p className='text-sm text-gray-600'>Valeur inventaire</p>
          </CardContent>
        </Card>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Products List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Tous les Produits</CardTitle>
              <Badge variant={activeProducts > 0 ? 'success' : 'secondary'}>
                {activeProducts} actifs
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher un produit...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              <div className='grid grid-cols-2 gap-2'>
                <Select
                  value={filterStatus}
                  onValueChange={(value: 'all' | 'active' | 'inactive') =>
                    setFilterStatus(value)
                  }
                >
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les statuts</SelectItem>
                    <SelectItem value='active'>Actifs</SelectItem>
                    <SelectItem value='inactive'>Inactifs</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={filterStock}
                  onValueChange={(value: 'all' | 'low' | 'out') =>
                    setFilterStock(value)
                  }
                >
                  <SelectTrigger>
                    <Package className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Stock' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les stocks</SelectItem>
                    <SelectItem value='low'>Stock faible</SelectItem>
                    <SelectItem value='out'>Rupture</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Products List */}
            <div className='max-h-96 overflow-y-auto'>
              {products.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <Package className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucun produit trouvé</p>
                </div>
              ) : (
                products.map((product: ProductResponse) => (
                  <div
                    key={product.id}
                    onClick={() => setSelectedProduct(product)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedProduct?.id === product.id
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-center space-x-3 mb-3'>
                      <div className='w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center overflow-hidden'>
                        {product.photoUrl ? (
                          <img
                            src={product.photoUrl}
                            alt={product.name}
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <Package className='h-5 w-5 text-blue-600' />
                        )}
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-gray-900 truncate'>
                          {product.name}
                        </p>
                        <p className='text-sm text-gray-500 truncate'>
                          {product.reference || 'Sans référence'}
                        </p>
                      </div>
                      {product.isActive ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <XCircle className='h-4 w-4 text-red-500' />
                      )}
                    </div>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center space-x-2'>
                        <Badge
                          variant={product.isActive ? 'success' : 'warning'}
                          size='sm'
                        >
                          {product.isActive ? 'Actif' : 'Inactif'}
                        </Badge>
                        {product.hasLowStock && (
                          <Badge variant='warning' size='sm'>
                            Stock faible
                          </Badge>
                        )}
                        {product.isOutOfStock && (
                          <Badge variant='destructive' size='sm'>
                            Rupture
                          </Badge>
                        )}
                      </div>
                      <span className='text-xs text-gray-500'>
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className='p-4 border-t flex items-center justify-between'>
                <p className='text-sm text-gray-600'>
                  Page {page} sur {totalPages}
                </p>
                <div className='flex items-center space-x-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product Detail */}
        <Card className='lg:col-span-2'>
          {selectedProduct ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center space-x-4'>
                    <div className='w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center overflow-hidden'>
                      {selectedProduct.photoUrl ? (
                        <img
                          src={selectedProduct.photoUrl}
                          alt={selectedProduct.name}
                          className='w-full h-full object-cover'
                        />
                      ) : (
                        <Package className='h-8 w-8 text-blue-600' />
                      )}
                    </div>
                    <div>
                      <CardTitle>{selectedProduct.name}</CardTitle>
                      <CardDescription>
                        {selectedProduct.reference || 'Sans référence'}
                      </CardDescription>
                    </div>
                  </div>
                  <div className='flex items-center space-x-2'>
                    <Button variant='outline' size='sm'>
                      <Eye className='h-4 w-4' />
                    </Button>
                    <Button variant='outline' size='sm'>
                      <Edit className='h-4 w-4' />
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => handleDeleteClick(selectedProduct.id)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Status and Price */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Statut du Produit
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-2'>
                          {selectedProduct.isActive ? (
                            <CheckCircle className='h-4 w-4 text-green-500' />
                          ) : (
                            <XCircle className='h-4 w-4 text-red-500' />
                          )}
                          <Badge
                            variant={
                              selectedProduct.isActive ? 'success' : 'warning'
                            }
                          >
                            {selectedProduct.isActive ? 'Actif' : 'Inactif'}
                          </Badge>
                        </div>
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => handleStatusClick(selectedProduct)}
                        >
                          {selectedProduct.isActive ? (
                            <>
                              <XCircle className='h-4 w-4 mr-2' />
                              Désactiver
                            </>
                          ) : (
                            <>
                              <CheckCircle className='h-4 w-4 mr-2' />
                              Activer
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>Prix et Ventes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center space-x-4'>
                        <div>
                          <p className='text-2xl font-bold text-gray-900'>
                            {formatPrice(selectedProduct.price)}
                          </p>
                          <p className='text-sm text-gray-600'>Prix unitaire</p>
                        </div>
                        <div>
                          <p className='text-2xl font-bold text-green-600'>
                            {selectedProduct.totalSold}
                          </p>
                          <p className='text-sm text-gray-600'>Vendus</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Stock Information */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Informations de Stock
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <Package className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Quantité</p>
                          <p className='font-medium'>
                            {selectedProduct.stockQuantity}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <AlertTriangle className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>
                            Seuil d'alerte
                          </p>
                          <p className='font-medium'>
                            {selectedProduct.lowStockThreshold}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        {selectedProduct.hasLowStock ? (
                          <AlertTriangle className='h-4 w-4 text-orange-500' />
                        ) : selectedProduct.isOutOfStock ? (
                          <XCircle className='h-4 w-4 text-red-500' />
                        ) : (
                          <CheckCircle className='h-4 w-4 text-green-500' />
                        )}
                        <div>
                          <p className='text-sm text-gray-600'>État</p>
                          <p className='font-medium'>
                            {selectedProduct.isOutOfStock
                              ? 'Rupture'
                              : selectedProduct.hasLowStock
                                ? 'Stock faible'
                                : 'OK'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Product Details */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Détails du Produit
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <Settings className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Slug</p>
                          <p className='font-medium'>{selectedProduct.slug}</p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <Star className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Note moyenne</p>
                          <p className='font-medium'>
                            {selectedProduct.averageRating.toFixed(1)} / 5
                          </p>
                        </div>
                      </div>
                      {selectedProduct.categoryName && (
                        <div className='flex items-center space-x-2'>
                          <Package className='h-4 w-4 text-gray-400' />
                          <div>
                            <p className='text-sm text-gray-600'>Catégorie</p>
                            <p className='font-medium'>
                              {selectedProduct.categoryName}
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedProduct.managerName && (
                        <div className='flex items-center space-x-2'>
                          <Settings className='h-4 w-4 text-gray-400' />
                          <div>
                            <p className='text-sm text-gray-600'>
                              Gestionnaire
                            </p>
                            <p className='font-medium'>
                              {selectedProduct.managerName}
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedProduct.description && (
                        <div className='flex items-start space-x-2 md:col-span-2'>
                          <Settings className='h-4 w-4 text-gray-400 mt-1' />
                          <div>
                            <p className='text-sm text-gray-600'>Description</p>
                            <p className='font-medium'>
                              {selectedProduct.description}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Discount Information */}
                {selectedProduct.discount && (
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>Promotion</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                        <div>
                          <p className='text-sm text-gray-600'>Réduction</p>
                          <p className='font-medium'>
                            {selectedProduct.discount}%
                          </p>
                        </div>
                        {selectedProduct.discountPrice && (
                          <div>
                            <p className='text-sm text-gray-600'>Prix promo</p>
                            <p className='font-medium'>
                              {formatPrice(selectedProduct.discountPrice)}
                            </p>
                          </div>
                        )}
                        {selectedProduct.discountStart && (
                          <div>
                            <p className='text-sm text-gray-600'>Début</p>
                            <p className='font-medium'>
                              {formatDate(selectedProduct.discountStart)}
                            </p>
                          </div>
                        )}
                        {selectedProduct.discountEnd && (
                          <div>
                            <p className='text-sm text-gray-600'>Fin</p>
                            <p className='font-medium'>
                              {formatDate(selectedProduct.discountEnd)}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Dates */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Dates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Date de création
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedProduct.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Dernière mise à jour
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedProduct.updatedAt)}
                        </p>
                      </div>
                      <div>
                        <p className='text-sm text-gray-600'>Activé le</p>
                        <p className='font-medium'>
                          {formatDate(selectedProduct.activatedAt)}
                        </p>
                      </div>
                      {selectedProduct.deactivatedAt && (
                        <div>
                          <p className='text-sm text-gray-600'>Désactivé le</p>
                          <p className='font-medium'>
                            {formatDate(selectedProduct.deactivatedAt)}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className='flex items-center space-x-3'>
                  <Button variant='outline'>
                    <Edit className='h-4 w-4 mr-2' />
                    Modifier
                  </Button>
                  <Button
                    variant='outline'
                    onClick={() => handleStatusClick(selectedProduct)}
                  >
                    {selectedProduct.isActive ? (
                      <>
                        <XCircle className='h-4 w-4 mr-2' />
                        Désactiver le produit
                      </>
                    ) : (
                      <>
                        <CheckCircle className='h-4 w-4 mr-2' />
                        Activer le produit
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className='flex items-center justify-center h-96'>
              <div className='text-center text-gray-500'>
                <Package className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                <p>Sélectionnez un produit pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title='Supprimer le produit'
        message='Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.'
        confirmLabel='Oui, supprimer'
        cancelLabel='Non, annuler'
        variant='danger'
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
            ? 'Désactiver le produit'
            : 'Activer le produit'
        }
        message={
          productToToggle?.isActive
            ? 'Êtes-vous sûr de vouloir désactiver ce produit ? Il ne sera plus visible pour les clients.'
            : 'Êtes-vous sûr de vouloir activer ce produit ? Il sera visible pour les clients.'
        }
        confirmLabel={
          productToToggle?.isActive ? 'Oui, désactiver' : 'Oui, activer'
        }
        cancelLabel='Non, annuler'
        variant={productToToggle?.isActive ? 'danger' : 'info'}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          setShowStatusConfirm(false);
          setProductToToggle(null);
        }}
      />
    </div>
  );
}
