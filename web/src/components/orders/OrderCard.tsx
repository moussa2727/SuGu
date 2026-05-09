// components/orders/OrderCard.tsx
'use client';

import { Order } from '@/types/order';
import { cn } from '@/lib/utils';

interface OrderCardProps {
  order: Order;
  onClick: () => void;
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

const paymentStatusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-gray-100 text-gray-800',
};

export function OrderCard({ order, onClick }: OrderCardProps) {
  const formattedDate = new Date(order.createdAt).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl border border-gray-100 p-6 cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <p className="text-sm font-mono text-gray-500">{order.orderNumber}</p>
          <p className="text-xs text-gray-400">{formattedDate}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-gray-900">{order.totalAmount.toFixed(2)} €</p>
          <p className="text-xs text-gray-500">{order.items.length} article(s)</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <span className={cn(
          "text-xs px-2 py-1 rounded-full font-medium",
          statusColors[order.orderStatus]
        )}>
          {order.orderStatus === 'PENDING' && 'En attente'}
          {order.orderStatus === 'CONFIRMED' && 'Confirmée'}
          {order.orderStatus === 'SHIPPED' && 'Expédiée'}
          {order.orderStatus === 'DELIVERED' && 'Livrée'}
          {order.orderStatus === 'CANCELLED' && 'Annulée'}
        </span>
        <span className={cn(
          "text-xs px-2 py-1 rounded-full font-medium",
          paymentStatusColors[order.paymentStatus]
        )}>
          {order.paymentStatus === 'PENDING' && 'Paiement en attente'}
          {order.paymentStatus === 'PAID' && 'Payé'}
          {order.paymentStatus === 'FAILED' && 'Échoué'}
          {order.paymentStatus === 'REFUNDED' && 'Remboursé'}
        </span>
      </div>
    </div>
  );
}