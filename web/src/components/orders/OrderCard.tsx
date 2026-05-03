'use client';

import { cn } from '@/src/lib/utils';
import { OrderResponse } from '@/src/types/orders.types';
import { StatusBadge } from './StatusBadge';

interface OrderCardProps {
  order: OrderResponse;
  onClick?: () => void;
  className?: string;
}

export function OrderCard({ order, onClick, className }: OrderCardProps) {
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white rounded-xl border border-gray-100 p-5 hover:border-gray-200 transition-colors cursor-pointer',
        className
      )}
    >
      {/* Header */}
      <div className='flex items-start justify-between mb-4'>
        <div>
          <h3 className='font-semibold text-gray-900'>{order.orderNumber}</h3>
          <p className='text-sm text-gray-500 mt-1'>
            {formatDate(order.createdAt)}
          </p>
        </div>
        <div className='flex gap-2'>
          <StatusBadge status={order.orderStatus} type='order' />
          <StatusBadge status={order.paymentStatus} type='payment' />
        </div>
      </div>

      {/* Items Preview */}
      <div className='mb-4'>
        <p className='text-sm text-gray-600'>
          {order.items.length} article{order.items.length !== 1 ? 's' : ''}
        </p>
        <p className='text-xs text-gray-400 mt-1'>
          {order.items
            .slice(0, 2)
            .map(item => item.productName)
            .join(', ')}
          {order.items.length > 2 && ` et ${order.items.length - 2} autres`}
        </p>
      </div>

      {/* Total */}
      <div className='flex items-center justify-between pt-4 border-t border-gray-100'>
        <span className='text-sm text-gray-500'>Total</span>
        <span className='font-semibold text-gray-900'>
          {order.totalAmount.toFixed(2)} €
        </span>
      </div>
    </div>
  );
}

export default OrderCard;
