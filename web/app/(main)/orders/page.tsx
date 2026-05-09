'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Filter } from 'lucide-react';
import { OrderCard } from '@/components/orders/OrderCard';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useOrder } from '@/hooks/useOrder';
import { useAuth } from '@/hooks/useAuth';

// Enums basés sur le backend (Prisma)
enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export default function OrdersPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { orders, isLoading, error, fetchOrders, clearError } = useOrder();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push('/auth/connexion');
      return;
    }
    fetchOrders();
  }, [user, isAuthenticated, fetchOrders, router]);

  const filteredOrders = orders.filter(order => {
    if (statusFilter !== 'all' && order.orderStatus !== statusFilter)
      return false;
    if (paymentFilter !== 'all' && order.paymentStatus !== paymentFilter)
      return false;
    return true;
  });

  const handleOrderClick = (orderId: string) => {
    router.push(`/orders/${orderId}`);
  };

  const handleClearFilters = () => {
    setStatusFilter('all');
    setPaymentFilter('all');
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='flex items-center gap-4 mb-8'>
          <button
            onClick={() => router.back()}
            className='text-gray-500 hover:text-gray-700'
          >
            <ChevronLeft className='h-5 w-5' />
          </button>
          <div>
            <h1 className='text-2xl font-bold text-gray-900'>Mes commandes</h1>
            <p className='text-sm text-gray-500'>
              {orders.length} commande{orders.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className='flex items-center gap-4 mb-6 flex-wrap'>
          <div className='flex items-center gap-2'>
            <Filter className='h-4 w-4 text-gray-400' />
            <span className='text-sm text-gray-500'>Filtres:</span>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className='w-40'>
              <SelectValue placeholder='Statut commande' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>Tous</SelectItem>
              <SelectItem value={OrderStatus.PENDING}>En attente</SelectItem>
              <SelectItem value={OrderStatus.CONFIRMED}>Confirmée</SelectItem>
              <SelectItem value={OrderStatus.SHIPPED}>Expédiée</SelectItem>
              <SelectItem value={OrderStatus.DELIVERED}>Livrée</SelectItem>
              <SelectItem value={OrderStatus.CANCELLED}>Annulée</SelectItem>
            </SelectContent>
          </Select>
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className='w-40'>
              <SelectValue placeholder='Statut paiement' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>Tous</SelectItem>
              <SelectItem value={PaymentStatus.PENDING}>En attente</SelectItem>
              <SelectItem value={PaymentStatus.PAID}>Payé</SelectItem>
              <SelectItem value={PaymentStatus.FAILED}>Échoué</SelectItem>
              <SelectItem value={PaymentStatus.REFUNDED}>Remboursé</SelectItem>
            </SelectContent>
          </Select>
          {(statusFilter !== 'all' || paymentFilter !== 'all') && (
            <Button
              variant='ghost'
              size='sm'
              onClick={handleClearFilters}
            >
              Réinitialiser
            </Button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className='mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm'>
            {error}
          </div>
        )}

        {/* Loading */}
        {isLoading && !orders.length ? (
          <div className='animate-pulse space-y-4'>
            {[1, 2, 3].map(i => (
              <div key={i} className='h-40 bg-gray-200 rounded-xl' />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className='text-center py-16'>
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>
              Aucune commande
            </h2>
            <p className='text-gray-500 mb-4'>
              {statusFilter !== 'all' || paymentFilter !== 'all'
                ? 'Aucune commande ne correspond à vos filtres.'
                : "Vous n'avez pas encore passé de commande."}
            </p>
            {(statusFilter !== 'all' || paymentFilter !== 'all') && (
              <Button
                variant='outline'
                onClick={handleClearFilters}
              >
                Voir toutes les commandes
              </Button>
            )}
            {statusFilter === 'all' && paymentFilter === 'all' && (
              <Button onClick={() => router.push('/products')}>
                Voir les produits
              </Button>
            )}
          </div>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
            {filteredOrders.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                onClick={() => handleOrderClick(order.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}