'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  X,
  Check,
  Clock,
  Package,
  Truck,
  AlertTriangle,
} from 'lucide-react';
import { StatusBadge } from '@/components/orders/StatusBadge';
import { Button } from '@/components/ui/button';
import { useOrder } from '@/hooks/useOrder';
import { cn } from '@/lib/utils';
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

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const {
    selectedOrder,
    isLoading,
    error,
    fetchOrderById,
    updateOrderStatus,
    clearError,
  } = useOrder();

  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push('/auth/connexion');
      return;
    }
    fetchOrderById(id);
  }, [user, isAuthenticated, id, fetchOrderById, router]);

  const order = selectedOrder;

  // Check if order can be cancelled (PENDING or CONFIRMED only)
  const canCancel =
    order &&
    [OrderStatus.PENDING, OrderStatus.CONFIRMED].includes(order.orderStatus);

  const handleCancelOrder = async () => {
    if (
      !order ||
      !confirm(
        `Voulez-vous vraiment annuler la commande ${order.orderNumber} ?`
      )
    ) {
      return;
    }

    setIsCancelling(true);
    clearError();

    const result = await updateOrderStatus(id, {
      orderStatus: OrderStatus.CANCELLED,
      reason: 'Annulation par le client',
    });

    setIsCancelling(false);

    if (!result) {
      console.error('Error cancelling order');
    } else {
      fetchOrderById(id);
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  if (isLoading && !order) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='animate-pulse space-y-4'>
            <div className='h-8 bg-gray-200 rounded w-1/4' />
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
              <div className='lg:col-span-2 space-y-4'>
                <div className='h-64 bg-gray-200 rounded-xl' />
                <div className='h-64 bg-gray-200 rounded-xl' />
              </div>
              <div className='h-96 bg-gray-200 rounded-xl' />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900 mb-2'>
            Commande non trouvée
          </h1>
          <p className='text-gray-500 mb-4'>
            Cette commande n'existe pas ou a été supprimée.
          </p>
          <Button onClick={() => router.push('/orders')}>
            Retour aux commandes
          </Button>
        </div>
      </div>
    );
  }

  const formatDate = (date: string | Date) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusLabel = (status: OrderStatus): string => {
    switch (status) {
      case OrderStatus.PENDING:
        return 'En attente';
      case OrderStatus.CONFIRMED:
        return 'Confirmée';
      case OrderStatus.SHIPPED:
        return 'Expédiée';
      case OrderStatus.DELIVERED:
        return 'Livrée';
      case OrderStatus.CANCELLED:
        return 'Annulée';
      default:
        return status;
    }
  };

  const getTimelineIcon = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING:
        return <Clock className='h-4 w-4' />;
      case OrderStatus.CONFIRMED:
        return <Check className='h-4 w-4' />;
      case OrderStatus.SHIPPED:
        return <Truck className='h-4 w-4' />;
      case OrderStatus.DELIVERED:
        return <Check className='h-4 w-4' />;
      case OrderStatus.CANCELLED:
        return <X className='h-4 w-4' />;
      default:
        return <Clock className='h-4 w-4' />;
    }
  };

  const getTimelineColor = (status: OrderStatus): string => {
    switch (status) {
      case OrderStatus.CANCELLED:
        return 'bg-red-100 text-red-600';
      case OrderStatus.DELIVERED:
        return 'bg-green-100 text-green-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  // Construire l'historique basé sur le statut actuel et la date de création
  const buildTimeline = () => {
    const timeline = [];

    // Ajouter la création de la commande
    timeline.push({
      id: 'creation',
      status: OrderStatus.PENDING,
      description: 'Commande créée',
      createdAt: order.createdAt,
    });

    // Si la commande est confirmée ou plus avancée
    if (
      order.orderStatus !== OrderStatus.PENDING &&
      order.orderStatus !== OrderStatus.CANCELLED
    ) {
      timeline.push({
        id: 'confirmed',
        status: OrderStatus.CONFIRMED,
        description: 'Commande confirmée',
        createdAt: order.updatedAt, // Utiliser updatedAt comme approximation
      });
    }

    // Si la commande est expédiée ou livrée
    if (
      order.orderStatus === OrderStatus.SHIPPED ||
      order.orderStatus === OrderStatus.DELIVERED
    ) {
      timeline.push({
        id: 'shipped',
        status: OrderStatus.SHIPPED,
        description: 'Commande expédiée',
        createdAt: order.updatedAt,
      });
    }

    // Si la commande est livrée
    if (order.orderStatus === OrderStatus.DELIVERED) {
      timeline.push({
        id: 'delivered',
        status: OrderStatus.DELIVERED,
        description: 'Commande livrée',
        createdAt: order.updatedAt,
      });
    }

    // Si la commande est annulée
    if (order.orderStatus === OrderStatus.CANCELLED) {
      timeline.push({
        id: 'cancelled',
        status: OrderStatus.CANCELLED,
        description: 'Commande annulée',
        createdAt: order.updatedAt,
      });
    }

    // Trier par date (plus récent en premier)
    return timeline.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  };

  const timelineItems = buildTimeline();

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
          <div className='flex-1'>
            <h1 className='text-2xl font-bold text-gray-900'>
              Commande {order.orderNumber}
            </h1>
            <p className='text-sm text-gray-500'>
              {formatDate(order.createdAt)}
            </p>
          </div>
          <div className='flex gap-2'>
            <StatusBadge status={order.orderStatus} type='order' />
            <StatusBadge status={order.paymentStatus} type='payment' />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className='mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm flex items-center gap-2'>
            <AlertTriangle className='h-4 w-4' />
            {error}
          </div>
        )}

        <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
          {/* Left Column */}
          <div className='lg:col-span-2 space-y-6'>
            {/* Client Info */}
            <div className='bg-white rounded-xl border border-gray-100 p-6'>
              <h2 className='font-semibold text-gray-900 mb-4'>
                Informations client
              </h2>
              <div className='grid grid-cols-2 gap-4 text-sm'>
                <div>
                  <p className='text-gray-500'>Nom</p>
                  <p className='font-medium text-gray-900'>
                    {order.clientName}
                  </p>
                </div>
                <div>
                  <p className='text-gray-500'>Téléphone</p>
                  <p className='font-medium text-gray-900'>
                    {order.clientPhone}
                  </p>
                </div>
                <div className='col-span-2'>
                  <p className='text-gray-500'>Email</p>
                  <p className='font-medium text-gray-900'>
                    {order.clientEmail}
                  </p>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className='bg-white rounded-xl border border-gray-100 p-6'>
              <h2 className='font-semibold text-gray-900 mb-4'>Articles</h2>
              <div className='space-y-4'>
                {order.items.map(item => (
                  <div
                    key={item.id}
                    className='flex items-center justify-between py-3 border-b border-gray-100 last:border-0'
                  >
                    <div className='flex-1'>
                      <p className='font-medium text-gray-900'>
                        {item.productName}
                      </p>
                      <p className='text-sm text-gray-500'>
                        Qté: {item.quantity} × {item.unitPrice.toFixed(2)} €
                      </p>
                    </div>
                    <p className='font-semibold text-gray-900'>
                      {(item.quantity * item.unitPrice).toFixed(2)} €
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline / Historique */}
            <div className='bg-white rounded-xl border border-gray-100 p-6'>
              <h2 className='font-semibold text-gray-900 mb-4'>Historique</h2>
              <div className='space-y-4'>
                {timelineItems.map((item, index) => (
                  <div key={item.id} className='flex gap-4'>
                    <div
                      className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                        getTimelineColor(item.status)
                      )}
                    >
                      {getTimelineIcon(item.status)}
                    </div>
                    <div className='flex-1'>
                      <div className='flex items-center justify-between'>
                        <p className='font-medium text-gray-900'>
                          {getStatusLabel(item.status)}
                        </p>
                        <p className='text-xs text-gray-500'>
                          {formatDate(item.createdAt)}
                        </p>
                      </div>
                      <p className='text-sm text-gray-500 mt-1'>
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className='lg:col-span-1'>
            <div className='lg:sticky lg:top-24 space-y-6'>
              {/* Financial Summary */}
              <div className='bg-white rounded-xl border border-gray-100 p-6'>
                <h2 className='font-semibold text-gray-900 mb-4'>
                  Récapitulatif
                </h2>
                <div className='space-y-2'>
                  <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Sous-total</span>
                    <span className='font-medium text-gray-900'>
                      {order.subtotal.toFixed(2)} €
                    </span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Livraison</span>
                    <span className='font-medium text-gray-900'>
                      {order.shippingCost.toFixed(2)} €
                    </span>
                  </div>
                  {order.taxAmount > 0 && (
                    <div className='flex justify-between text-sm'>
                      <span className='text-gray-500'>Taxes</span>
                      <span className='font-medium text-gray-900'>
                        {order.taxAmount.toFixed(2)} €
                      </span>
                    </div>
                  )}
                  {order.discount > 0 && (
                    <div className='flex justify-between text-sm text-green-600'>
                      <span>Remise</span>
                      <span className='font-medium'>
                        -{order.discount.toFixed(2)} €
                      </span>
                    </div>
                  )}
                  <div className='flex justify-between text-lg font-semibold pt-2 border-t border-gray-100'>
                    <span className='text-gray-900'>Total</span>
                    <span className='text-gray-900'>
                      {order.totalAmount.toFixed(2)} €
                    </span>
                  </div>
                </div>
              </div>

              {/* Cancel Button */}
              {canCancel && (
                <Button
                  variant='outline'
                  className='w-full text-red-600 border-red-200 hover:bg-red-50'
                  onClick={handleCancelOrder}
                  disabled={isCancelling}
                >
                  {isCancelling ? 'Annulation...' : 'Annuler la commande'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}