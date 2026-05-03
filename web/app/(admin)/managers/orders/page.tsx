'use client';

import { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Search,
  Filter,
  Eye,
  RefreshCw,
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  Shield,
  Lock,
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
import { useOrders } from '@/src/hooks/useOrders';
import { useAuthStore } from '@/src/stores/authStore';
import { OrderStatus, PaymentStatus } from '@/src/types/orders.types';

export default function ManagerOrdersPage() {
  const {
    myOrders,
    myOrdersTotal,
    selectedOrder,
    isLoading,
    isManager,
    canManageOrders,
    fetchOrders,
    getOrder,
    updateOrderStatus,
    updatePaymentStatus,
    setSelectedOrder,
    clearError,
  } = useOrders();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Fetch orders on mount
  useEffect(() => {
    if (isManager) {
      fetchOrders({ page, limit });
    }
  }, [isManager, page, limit, fetchOrders]);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getOrderStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return <Clock className='h-4 w-4 text-yellow-500' />;
      case 'CONFIRMED':
        return <CheckCircle className='h-4 w-4 text-blue-500' />;
      case 'PROCESSING':
        return <Package className='h-4 w-4 text-purple-500' />;
      case 'SHIPPED':
        return <Truck className='h-4 w-4 text-green-500' />;
      case 'DELIVERED':
        return <CheckCircle className='h-4 w-4 text-green-600' />;
      case 'CANCELLED':
        return <XCircle className='h-4 w-4 text-red-500' />;
      default:
        return <Clock className='h-4 w-4 text-gray-400' />;
    }
  };

  const getOrderStatusColor = (
    status: OrderStatus
  ): 'warning' | 'info' | 'success' | 'destructive' | 'secondary' => {
    switch (status) {
      case 'PENDING':
        return 'warning';
      case 'CONFIRMED':
        return 'info';
      case 'PROCESSING':
        return 'info';
      case 'SHIPPED':
        return 'success';
      case 'DELIVERED':
        return 'success';
      case 'CANCELLED':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getPaymentStatusColor = (
    status: PaymentStatus
  ): 'warning' | 'success' | 'destructive' | 'secondary' => {
    switch (status) {
      case 'PENDING':
        return 'warning';
      case 'PAID':
        return 'success';
      case 'FAILED':
        return 'destructive';
      case 'REFUNDED':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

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

  const getPaymentStatusLabel = (status: PaymentStatus) => {
    const labels: Record<PaymentStatus, string> = {
      PENDING: 'En attente',
      PAID: 'Payé',
      FAILED: 'Échoué',
      REFUNDED: 'Remboursé',
    };
    return labels[status] || status;
  };

  const handleViewOrder = async (orderId: string) => {
    await getOrder(orderId);
  };

  const handleStatusChange = async (
    orderId: string,
    newStatus: OrderStatus
  ) => {
    await updateOrderStatus(orderId, { orderStatus: newStatus });
  };

  const handlePaymentStatusChange = async (
    orderId: string,
    newStatus: PaymentStatus
  ) => {
    await updatePaymentStatus(orderId, { paymentStatus: newStatus });
  };

  // Show loader while fetching
  if (isLoading && !myOrders) {
    return <AdministratorsLoader />;
  }

  // Accès réservé aux gestionnaires et administrateurs
  if (!isManager) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[60vh] space-y-4'>
        <div className='bg-red-100 p-4 rounded-full'>
          <Shield className='h-16 w-16 text-red-600' />
        </div>
        <h2 className='text-2xl font-bold text-gray-900'>Accès Réservé</h2>
        <p className='text-gray-600 text-center max-w-md'>
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          gestionnaires peuvent gérer les commandes.
        </p>
        <div className='flex items-center space-x-2 text-sm text-gray-500'>
          <Lock className='h-4 w-4' />
          <span>Rôle requis: MANAGER</span>
        </div>
      </div>
    );
  }

  const filteredOrders =
    myOrders?.filter(order => {
      const matchesSearch =
        order.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        filterStatus === 'all' || order.orderStatus === filterStatus;
      return matchesSearch && matchesStatus;
    }) || [];

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Mes Commandes</h1>
          <p className='text-gray-600'>
            Gérez les commandes de votre entreprise
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button
            variant='outline'
            onClick={() => fetchOrders({ page, limit })}
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Commandes
            </CardTitle>
            <ShoppingCart className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {myOrdersTotal || 0}
            </div>
            <p className='text-sm text-gray-600'>Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              En attente
            </CardTitle>
            <Clock className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {myOrders?.filter(o => o.orderStatus === 'PENDING').length || 0}
            </div>
            <p className='text-sm text-gray-600'>À traiter</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              En cours
            </CardTitle>
            <Package className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {myOrders?.filter(o => o.orderStatus === 'PROCESSING').length ||
                0}
            </div>
            <p className='text-sm text-gray-600'>En traitement</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Livrées
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {myOrders?.filter(o => o.orderStatus === 'DELIVERED').length || 0}
            </div>
            <p className='text-sm text-gray-600'>Complétées</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle>Liste des Commandes</CardTitle>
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
                  <SelectItem value='PENDING'>En attente</SelectItem>
                  <SelectItem value='CONFIRMED'>Confirmées</SelectItem>
                  <SelectItem value='PROCESSING'>En cours</SelectItem>
                  <SelectItem value='SHIPPED'>Expédiées</SelectItem>
                  <SelectItem value='DELIVERED'>Livrées</SelectItem>
                  <SelectItem value='CANCELLED'>Annulées</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredOrders.length > 0 ? (
            <div className='space-y-4'>
              {filteredOrders.map(order => (
                <div
                  key={order.id}
                  className='p-4 border rounded-lg hover:bg-gray-50 transition-colors'
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-3 mb-2'>
                        <span className='font-medium text-gray-900'>
                          {order.id}
                        </span>
                        {getOrderStatusIcon(order.orderStatus)}
                      </div>
                      <p className='text-sm text-gray-600 mb-2'>
                        {order.clientName || 'Client inconnu'}
                      </p>
                      <div className='flex items-center space-x-2 mb-2'>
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
                      <div className='flex items-center space-x-4 text-sm text-gray-500'>
                        <span>{order.items?.length || 0} articles</span>
                        <span>{formatPrice(order.totalAmount)}</span>
                        <span>{formatDate(order.createdAt)}</span>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleViewOrder(order.id)}
                      >
                        <Eye className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <ShoppingCart className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucune commande trouvée</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <Card>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <div>
                <CardTitle>Détail de la Commande {selectedOrder.id}</CardTitle>
                <CardDescription>
                  {formatDate(selectedOrder.createdAt)}
                </CardDescription>
              </div>
              <Button variant='outline' onClick={() => setSelectedOrder(null)}>
                Fermer
              </Button>
            </div>
          </CardHeader>
          <CardContent className='space-y-6'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <p className='text-sm text-gray-600'>Client</p>
                <p className='font-medium'>
                  {selectedOrder.clientName || 'N/A'}
                </p>
              </div>
              <div>
                <p className='text-sm text-gray-600'>Statut commande</p>
                <Badge variant={getOrderStatusColor(selectedOrder.orderStatus)}>
                  {getOrderStatusLabel(selectedOrder.orderStatus)}
                </Badge>
              </div>
              <div>
                <p className='text-sm text-gray-600'>Statut paiement</p>
                <Badge
                  variant={getPaymentStatusColor(selectedOrder.paymentStatus)}
                >
                  {getPaymentStatusLabel(selectedOrder.paymentStatus)}
                </Badge>
              </div>
              <div>
                <p className='text-sm text-gray-600'>Total</p>
                <p className='font-bold text-lg'>
                  {formatPrice(selectedOrder.totalAmount)}
                </p>
              </div>
            </div>

            <div className='flex items-center space-x-3'>
              <Button
                variant='outline'
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.CONFIRMED)
                }
              >
                Confirmer
              </Button>
              <Button
                variant='outline'
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.PROCESSING)
                }
              >
                En cours
              </Button>
              <Button
                variant='outline'
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.SHIPPED)
                }
              >
                Expédier
              </Button>
              <Button
                variant='outline'
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.DELIVERED)
                }
              >
                Livrer
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
