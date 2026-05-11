// components/orders/OrderDetail.tsx
'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from './StatusBadge';
import { cn } from '@/lib/utils';
import { useOrder } from '@/hooks/useOrder';
import { Skeleton } from '@/components/ui/skeleton';

interface OrderDetailProps {
  orderId?: string;
  onBack?: () => void;
  className?: string;
}

export function OrderDetail({ orderId: propOrderId, onBack, className }: OrderDetailProps) {
  const router = useRouter();
  const params = useParams();
  const orderId = propOrderId || (params?.id as string);

  const {
    selectedOrder: order,
    isLoading,
    error,
    invoiceExists,
    fetchOrderById,
    downloadInvoice,
    deleteInvoice,
    checkInvoice,
    clearError,
  } = useOrder();

  useEffect(() => {
    if (orderId) {
      fetchOrderById(orderId);
      checkInvoice(orderId);
    }
  }, [orderId, fetchOrderById, checkInvoice]);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const handleDownloadInvoice = async () => {
    if (orderId) {
      await downloadInvoice(orderId);
    }
  };

  const handleDeleteInvoice = async () => {
    if (orderId && confirm('Supprimer cette facture ?')) {
      await deleteInvoice(orderId);
    }
  };

  const handleRetry = () => {
    clearError();
    if (orderId) {
      fetchOrderById(orderId);
    }
  };

  if (isLoading && !order) {
    return <OrderDetailSkeleton />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-2">{error}</p>
        <Button variant="outline" onClick={handleRetry}>
          Réessayer
        </Button>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Commande {order.orderNumber}
            </h1>
            <p className="text-sm text-gray-500">
              Créée le {new Date(order.createdAt).toLocaleDateString('fr-FR')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {invoiceExists[order.id] ? (
            <>
              <Button variant="outline" size="sm" onClick={handleDownloadInvoice}>
                <Download className="h-4 w-4 mr-1" />
                Télécharger
              </Button>
              <Button variant="ghost" size="sm" onClick={handleDeleteInvoice}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Facture non disponible
            </Button>
          )}
        </div>
      </div>

      {/* Status */}
      <div className="flex flex-wrap gap-3">
        <StatusBadge status={order.orderStatus} type="order" />
        <StatusBadge status={order.paymentStatus} type="payment" />
      </div>

      {/* Client info */}
      <Card>
        <CardHeader>
          <CardTitle>Informations client</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>
            <span className="font-medium">Nom :</span> {order.clientName}
          </p>
          <p>
            <span className="font-medium">Email :</span> {order.clientEmail}
          </p>
          <p>
            <span className="font-medium">Téléphone :</span> {order.clientPhone}
          </p>
        </CardContent>
      </Card>

      {/* Items */}
      <Card>
        <CardHeader>
          <CardTitle>Articles</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
              >
                <div>
                  <p className="font-medium text-gray-900">{item.productName}</p>
                  <p className="text-sm text-gray-500">
                    Quantité: {item.quantity} × {item.unitPrice.toFixed(2)} €
                  </p>
                </div>
                <p className="font-semibold text-gray-900">
                  {item.subtotal.toFixed(2)} €
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-gray-200 space-y-1 text-right">
            <p className="text-sm text-gray-500">
              Sous-total: {order.subtotal.toFixed(2)} €
            </p>
            <p className="text-sm text-gray-500">
              Livraison: {order.shippingCost.toFixed(2)} €
            </p>
            <p className="text-sm text-gray-500">
              Taxe: {order.taxAmount.toFixed(2)} €
            </p>
            <p className="text-lg font-bold text-gray-900">
              Total: {order.totalAmount.toFixed(2)} €
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32 mt-1" />
        </div>
      </div>
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default OrderDetail;