// components/orders/OrderList.tsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Package, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { OrderCard } from './OrderCard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useOrder } from '@/hooks/useOrder';
import type { OrderQueryParams } from '@/types/order';

interface OrderListProps {
  initialParams?: OrderQueryParams;
  onOrderClick?: (orderId: string) => void;
  className?: string;
  showPagination?: boolean;
  emptyMessage?: string;
}

export function OrderList({
  initialParams = {},
  onOrderClick,
  className,
  showPagination = true,
  emptyMessage = 'Aucune commande trouvée',
}: OrderListProps) {
  const router = useRouter();
  const {
    orders,
    total,
    page,
    limit,
    isLoading,
    error,
    fetchOrders,
    clearError,
  } = useOrder();

  const [params, setParams] = useState<OrderQueryParams>({
    page: 1,
    limit: 10,
    ...initialParams,
  });

  const totalPages = Math.ceil(total / limit);

  // Charger les commandes quand les paramètres changent
  useEffect(() => {
    fetchOrders(params);
  }, [fetchOrders, params]);

  const handlePageChange = useCallback((newPage: number) => {
    setParams(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOrderClick = useCallback((orderId: string) => {
    if (onOrderClick) {
      onOrderClick(orderId);
    } else {
      router.push(`/dashboard/orders/${orderId}`);
    }
  }, [onOrderClick, router]);

  const handleRetry = useCallback(() => {
    clearError();
    fetchOrders(params);
  }, [clearError, fetchOrders, params]);

  // Loading state
  if (isLoading && orders.length === 0) {
    return (
      <div className={cn('flex flex-col items-center justify-center py-12', className)}>
        <Loader2 className="h-8 w-8 animate-spin text-gray-400 mb-3" />
        <p className="text-gray-500">Chargement des commandes...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={cn('text-center py-12', className)}>
        <div className="text-6xl mb-4">⚠️</div>
        <p className="text-red-500 mb-2">{error}</p>
        <Button variant="outline" onClick={handleRetry}>
          Réessayer
        </Button>
      </div>
    );
  }

  // Empty state
  if (orders.length === 0) {
    return (
      <div className={cn('text-center py-12', className)}>
        <Package className="h-12 w-12 mx-auto text-gray-300 mb-3" />
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Liste des commandes */}
      <div className="space-y-3">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onClick={() => handleOrderClick(order.id)}
          />
        ))}
      </div>

      {/* Pagination */}
      {showPagination && totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            {((page - 1) * limit) + 1} - {Math.min(page * limit, total)} sur {total} commandes
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-gray-600 px-2">
              Page {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderList;