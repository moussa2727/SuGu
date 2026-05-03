'use client';

import { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Search,
  Filter,
  Eye,
  Download,
  Package,
  Truck,
  CreditCard,
  DollarSign,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  User,
  Phone,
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
import { useOrders } from '@/src/hooks/useOrders';
import {
  OrderResponse,
  OrderQuery,
  OrderStatus,
  PaymentStatus,
} from '@/src/types/orders.types';

export default function OrdersPage() {
  const {
    orders,
    page,
    limit,
    totalPages,
    isLoading,
    isAdmin,
    fetchOrders,
    updateOrderStatus,
    updatePaymentStatus,
    deleteOrder,
    clearError,
  } = useOrders();

  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(
    null
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOrderStatus, setFilterOrderStatus] = useState<
    'all' | keyof typeof OrderStatus
  >('all');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<
    'all' | keyof typeof PaymentStatus
  >('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [orderToToggle, setOrderToToggle] = useState<OrderResponse | null>(
    null
  );
  const [statusAction, setStatusAction] = useState<'order' | 'payment'>(
    'order'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 10;

  // Fetch orders on mount and when filters change
  useEffect(() => {
    const query: OrderQuery = { page: currentPage, limit: PAGE_LIMIT };
    if (filterOrderStatus !== 'all')
      query.orderStatus = filterOrderStatus as OrderStatus;
    if (filterPaymentStatus !== 'all')
      query.paymentStatus = filterPaymentStatus as PaymentStatus;
    fetchOrders(query);
  }, [currentPage, filterOrderStatus, filterPaymentStatus, fetchOrders]);

  // Get order stats
  const getOrderStats = () => {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0
    );
    const pendingOrders = orders.filter(
      o => o.orderStatus === 'PENDING'
    ).length;
    const processingOrders = orders.filter(
      o => o.orderStatus === 'PROCESSING'
    ).length;
    const shippedOrders = orders.filter(
      o => o.orderStatus === 'SHIPPED'
    ).length;
    const deliveredOrders = orders.filter(
      o => o.orderStatus === 'DELIVERED'
    ).length;
    const cancelledOrders = orders.filter(
      o => o.orderStatus === 'CANCELLED'
    ).length;
    const paidOrders = orders.filter(o => o.paymentStatus === 'PAID').length;
    const pendingPayments = orders.filter(
      o => o.paymentStatus === 'PENDING'
    ).length;

    return {
      totalOrders,
      totalRevenue,
      pendingOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      paidOrders,
      pendingPayments,
    };
  };

  const {
    totalOrders,
    totalRevenue,
    pendingOrders,
    processingOrders,
    shippedOrders,
    deliveredOrders,
    cancelledOrders,
    paidOrders,
    pendingPayments,
  } = getOrderStats();

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    fetchOrders({ page: newPage, limit });
  };

  // Handle refresh
  const handleRefresh = () => {
    clearError();
    fetchOrders({ page, limit });
  };

  // Handle delete
  const handleDeleteClick = (orderId: string) => {
    setOrderToDelete(orderId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (orderToDelete && isAdmin) {
      const result = await deleteOrder(orderToDelete);
      if (result.error) {
        console.error('Delete error:', result.error);
      } else {
        setSelectedOrder(null);
      }
    }
    setShowDeleteConfirm(false);
    setOrderToDelete(null);
  };

  // Handle status toggle
  const handleStatusClick = (
    order: OrderResponse,
    action: 'order' | 'payment'
  ) => {
    setOrderToToggle(order);
    setStatusAction(action);
    setShowStatusConfirm(true);
  };

  const handleConfirmStatus = async () => {
    if (orderToToggle && isAdmin) {
      if (statusAction === 'order') {
        const result = await updateOrderStatus(orderToToggle.id, {
          orderStatus: orderToToggle.orderStatus,
        });
        if (result.error) {
          console.error('Status error:', result.error);
        } else if (result.data) {
          setSelectedOrder(result.data);
        }
      } else {
        const result = await updatePaymentStatus(orderToToggle.id, {
          paymentStatus: orderToToggle.paymentStatus,
        });
        if (result.error) {
          console.error('Payment status error:', result.error);
        } else if (result.data) {
          setSelectedOrder(result.data);
        }
      }
    }
    setShowStatusConfirm(false);
    setOrderToToggle(null);
  };

  // Get order status label
  const getOrderStatusLabel = (status: OrderStatus) => {
    const labels: Record<OrderStatus, string> = {
      PENDING: 'En attente',
      CONFIRMED: 'Confirmée',
      PROCESSING: 'En cours',
      SHIPPED: 'Expédiée',
      DELIVERED: 'Livrée',
      CANCELLED: 'Annulée',
    };
    return labels[status] || status;
  };

  // Get payment status label
  const getPaymentStatusLabel = (status: PaymentStatus) => {
    const labels: Record<PaymentStatus, string> = {
      PENDING: 'En attente',
      PAID: 'Payé',
      FAILED: 'Échoué',
      REFUNDED: 'Remboursé',
    };
    return labels[status] || status;
  };

  // Get order status color
  const getOrderStatusColor = (
    status: OrderStatus
  ): 'warning' | 'info' | 'success' | 'destructive' | 'secondary' => {
    const colors: Record<
      OrderStatus,
      'warning' | 'info' | 'success' | 'destructive' | 'secondary'
    > = {
      PENDING: 'warning',
      CONFIRMED: 'info',
      PROCESSING: 'info',
      SHIPPED: 'success',
      DELIVERED: 'success',
      CANCELLED: 'destructive',
    };
    return colors[status] || 'secondary';
  };

  // Get payment status color
  const getPaymentStatusColor = (
    status: PaymentStatus
  ): 'warning' | 'success' | 'destructive' | 'secondary' => {
    const colors: Record<
      PaymentStatus,
      'warning' | 'success' | 'destructive' | 'secondary'
    > = {
      PENDING: 'warning',
      PAID: 'success',
      FAILED: 'destructive',
      REFUNDED: 'destructive',
    };
    return colors[status] || 'secondary';
  };

  // Get order status icon
  const getOrderStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return <Clock className='h-4 w-4 text-yellow-500' />;
      case 'CONFIRMED':
        return <CheckCircle className='h-4 w-4 text-blue-500' />;
      case 'PROCESSING':
        return <RefreshCw className='h-4 w-4 text-blue-500' />;
      case 'SHIPPED':
        return <Truck className='h-4 w-4 text-purple-500' />;
      case 'DELIVERED':
        return <CheckCircle className='h-4 w-4 text-green-500' />;
      case 'CANCELLED':
        return <XCircle className='h-4 w-4 text-red-500' />;
      default:
        return <Clock className='h-4 w-4 text-gray-400' />;
    }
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
  if (isLoading && orders.length === 0) {
    return <AdministratorsLoader />;
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Commandes</h1>
          <p className='text-gray-600'>
            Gérez toutes les commandes de la plateforme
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
            Nouvelle Commande
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-5 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Commandes
            </CardTitle>
            <ShoppingCart className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {totalOrders}
            </div>
            <p className='text-sm text-gray-600'>Toutes les commandes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Chiffre d'affaires
            </CardTitle>
            <DollarSign className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {formatPrice(totalRevenue)}
            </div>
            <p className='text-sm text-gray-600'>Total revenu</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              En attente
            </CardTitle>
            <Clock className='h-4 w-4 text-yellow-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {pendingOrders}
            </div>
            <p className='text-sm text-gray-600'>Commandes en attente</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              En cours
            </CardTitle>
            <RefreshCw className='h-4 w-4 text-blue-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {processingOrders}
            </div>
            <p className='text-sm text-gray-600'>En traitement</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Livrées
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-green-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {deliveredOrders}
            </div>
            <p className='text-sm text-gray-600'>Commandes livrées</p>
          </CardContent>
        </Card>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Orders List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Toutes les Commandes</CardTitle>
              <Badge variant={paidOrders > 0 ? 'success' : 'secondary'}>
                {paidOrders} payées
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher une commande...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              <div className='grid grid-cols-2 gap-2'>
                <Select
                  value={filterOrderStatus}
                  onValueChange={(value: 'all' | keyof typeof OrderStatus) =>
                    setFilterOrderStatus(value)
                  }
                >
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut commande' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les statuts</SelectItem>
                    <SelectItem value='PENDING'>En attente</SelectItem>
                    <SelectItem value='CONFIRMED'>Confirmée</SelectItem>
                    <SelectItem value='PROCESSING'>En cours</SelectItem>
                    <SelectItem value='SHIPPED'>Expédiée</SelectItem>
                    <SelectItem value='DELIVERED'>Livrée</SelectItem>
                    <SelectItem value='CANCELLED'>Annulée</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={filterPaymentStatus}
                  onValueChange={(value: 'all' | keyof typeof PaymentStatus) =>
                    setFilterPaymentStatus(value)
                  }
                >
                  <SelectTrigger>
                    <CreditCard className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut paiement' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les statuts</SelectItem>
                    <SelectItem value='PENDING'>En attente</SelectItem>
                    <SelectItem value='PAID'>Payé</SelectItem>
                    <SelectItem value='FAILED'>Échoué</SelectItem>
                    <SelectItem value='REFUNDED'>Remboursé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Orders List */}
            <div className='max-h-96 overflow-y-auto'>
              {orders.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <ShoppingCart className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucune commande trouvée</p>
                </div>
              ) : (
                orders.map((order: OrderResponse) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedOrder?.id === order.id
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-start justify-between mb-2'>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-gray-900'>
                          {order.orderNumber}
                        </p>
                        <p className='text-sm text-gray-500 truncate'>
                          {order.clientName}
                        </p>
                      </div>
                      {getOrderStatusIcon(order.orderStatus)}
                    </div>
                    <div className='mb-2'>
                      <p className='text-sm text-gray-600'>
                        {order.items.length} articles
                      </p>
                      <p className='font-medium text-gray-900'>
                        {formatPrice(order.totalAmount)}
                      </p>
                    </div>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center space-x-2'>
                        <Badge
                          variant={getOrderStatusColor(order.orderStatus)}
                          size='sm'
                        >
                          {getOrderStatusLabel(order.orderStatus)}
                        </Badge>
                        <Badge
                          variant={getPaymentStatusColor(order.paymentStatus)}
                          size='sm'
                        >
                          {getPaymentStatusLabel(order.paymentStatus)}
                        </Badge>
                      </div>
                      <span className='text-xs text-gray-500'>
                        {formatDate(order.createdAt)}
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

        {/* Order Detail */}
        <Card className='lg:col-span-2'>
          {selectedOrder ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div>
                    <CardTitle>Commande {selectedOrder.orderNumber}</CardTitle>
                    <CardDescription>
                      Créée le {formatDate(selectedOrder.createdAt)}
                    </CardDescription>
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
                      onClick={() => handleDeleteClick(selectedOrder.id)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Order Status */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Statut de la Commande
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-2'>
                          {getOrderStatusIcon(selectedOrder.orderStatus)}
                          <Badge
                            variant={getOrderStatusColor(
                              selectedOrder.orderStatus
                            )}
                          >
                            {getOrderStatusLabel(selectedOrder.orderStatus)}
                          </Badge>
                        </div>
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() =>
                            handleStatusClick(selectedOrder, 'order')
                          }
                        >
                          {selectedOrder.orderStatus === 'PENDING' ? (
                            <>
                              <RefreshCw className='h-4 w-4 mr-2' />
                              Traiter
                            </>
                          ) : (
                            <>
                              <AlertTriangle className='h-4 w-4 mr-2' />
                              Marquer en attente
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Statut de Paiement
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-2'>
                          <CreditCard className='h-4 w-4 text-gray-400' />
                          <Badge
                            variant={getPaymentStatusColor(
                              selectedOrder.paymentStatus
                            )}
                          >
                            {getPaymentStatusLabel(selectedOrder.paymentStatus)}
                          </Badge>
                        </div>
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() =>
                            handleStatusClick(selectedOrder, 'payment')
                          }
                        >
                          {selectedOrder.paymentStatus === 'PENDING' ? (
                            <>
                              <DollarSign className='h-4 w-4 mr-2' />
                              Marquer payé
                            </>
                          ) : (
                            <>
                              <AlertTriangle className='h-4 w-4 mr-2' />
                              Marquer en attente
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Customer Info */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Informations Client
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <User className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Nom</p>
                          <p className='font-medium'>
                            {selectedOrder.clientName}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <CreditCard className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Email</p>
                          <p className='font-medium'>
                            {selectedOrder.clientEmail}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <Phone className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Téléphone</p>
                          <p className='font-medium'>
                            {selectedOrder.clientPhone}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Order Items */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Articles ({selectedOrder.items.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='space-y-3'>
                      {selectedOrder.items.map((item, index) => (
                        <div
                          key={index}
                          className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
                        >
                          <div className='flex items-center space-x-3'>
                            <Package className='h-5 w-5 text-gray-400' />
                            <div>
                              <p className='font-medium text-gray-900'>
                                {item.productName}
                              </p>
                              <p className='text-sm text-gray-500'>
                                Qté: {item.quantity}
                              </p>
                            </div>
                          </div>
                          <p className='font-medium text-gray-900'>
                            {formatPrice(item.unitPrice * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Order Summary */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Résumé de la Commande
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='space-y-2'>
                      <div className='flex justify-between'>
                        <span className='text-gray-600'>Sous-total</span>
                        <span className='font-medium'>
                          {formatPrice(selectedOrder.subtotal)}
                        </span>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-gray-600'>Livraison</span>
                        <span className='font-medium'>
                          {formatPrice(selectedOrder.shippingCost)}
                        </span>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-gray-600'>Taxes</span>
                        <span className='font-medium'>
                          {formatPrice(selectedOrder.taxAmount)}
                        </span>
                      </div>
                      {selectedOrder.discount > 0 && (
                        <div className='flex justify-between'>
                          <span className='text-gray-600'>Remise</span>
                          <span className='font-medium text-red-600'>
                            -{formatPrice(selectedOrder.discount)}
                          </span>
                        </div>
                      )}
                      <div className='flex justify-between text-lg font-bold'>
                        <span>Total</span>
                        <span>{formatPrice(selectedOrder.totalAmount)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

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
                          {formatDate(selectedOrder.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Dernière mise à jour
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedOrder.updatedAt)}
                        </p>
                      </div>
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
                    onClick={() => handleStatusClick(selectedOrder, 'order')}
                  >
                    {selectedOrder.orderStatus === 'PENDING' ? (
                      <>
                        <RefreshCw className='h-4 w-4 mr-2' />
                        Traiter
                      </>
                    ) : (
                      <>
                        <AlertTriangle className='h-4 w-4 mr-2' />
                        Marquer en attente
                      </>
                    )}
                  </Button>
                  <Button
                    variant='outline'
                    onClick={() => handleDeleteClick(selectedOrder.id)}
                  >
                    <Trash2 className='h-4 w-4 mr-2' />
                    Supprimer
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className='flex items-center justify-center h-96'>
              <div className='text-center text-gray-500'>
                <ShoppingCart className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                <p>Sélectionnez une commande pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title='Supprimer la commande'
        message='Êtes-vous sûr de vouloir supprimer cette commande ? Cette action est irréversible.'
        confirmLabel='Oui, supprimer'
        cancelLabel='Non, annuler'
        variant='danger'
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setOrderToDelete(null);
        }}
      />

      {/* Status Confirmation Modal */}
      <ConfirmModal
        isOpen={showStatusConfirm}
        title={
          statusAction === 'order'
            ? orderToToggle?.orderStatus === 'PENDING'
              ? 'Traiter la commande'
              : 'Marquer en attente'
            : orderToToggle?.paymentStatus === 'PENDING'
              ? 'Marquer payé'
              : 'Marquer en attente'
        }
        message={
          statusAction === 'order'
            ? orderToToggle?.orderStatus === 'PENDING'
              ? 'Êtes-vous sûr de vouloir traiter cette commande ?'
              : 'Êtes-vous sûr de vouloir marquer cette commande comme en attente ?'
            : orderToToggle?.paymentStatus === 'PENDING'
              ? 'Êtes-vous sûr de vouloir marquer cette commande comme payée ?'
              : 'Êtes-vous sûr de vouloir marquer le paiement comme en attente ?'
        }
        confirmLabel='Oui'
        cancelLabel='Non, annuler'
        variant='info'
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          setShowStatusConfirm(false);
          setOrderToToggle(null);
        }}
      />
    </div>
  );
}
