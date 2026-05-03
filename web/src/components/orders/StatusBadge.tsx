'use client';

import { cn } from '@/src/lib/utils';
import { OrderStatus, PaymentStatus } from '@/src/types/orders.types';

interface StatusBadgeProps {
  status: OrderStatus | PaymentStatus;
  type?: 'order' | 'payment';
  className?: string;
}

const orderStatusConfig: Record<
  OrderStatus,
  { bg: string; text: string; label: string }
> = {
  [OrderStatus.PENDING]: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-800',
    label: 'En attente',
  },
  [OrderStatus.CONFIRMED]: {
    bg: 'bg-blue-100',
    text: 'text-blue-800',
    label: 'Confirmée',
  },
  [OrderStatus.PROCESSING]: {
    bg: 'bg-purple-100',
    text: 'text-purple-800',
    label: 'En préparation',
  },
  [OrderStatus.SHIPPED]: {
    bg: 'bg-teal-100',
    text: 'text-teal-800',
    label: 'Expédiée',
  },
  [OrderStatus.DELIVERED]: {
    bg: 'bg-green-100',
    text: 'text-green-800',
    label: 'Livrée',
  },
  [OrderStatus.CANCELLED]: {
    bg: 'bg-red-100',
    text: 'text-red-800',
    label: 'Annulée',
  },
};

const paymentStatusConfig: Record<
  PaymentStatus,
  { bg: string; text: string; label: string }
> = {
  [PaymentStatus.PENDING]: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-800',
    label: 'En attente',
  },
  [PaymentStatus.PAID]: {
    bg: 'bg-green-100',
    text: 'text-green-800',
    label: 'Payé',
  },
  [PaymentStatus.FAILED]: {
    bg: 'bg-red-100',
    text: 'text-red-800',
    label: 'Échoué',
  },
  [PaymentStatus.REFUNDED]: {
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    label: 'Remboursé',
  },
};

export function StatusBadge({
  status,
  type = 'order',
  className,
}: StatusBadgeProps) {
  const config =
    type === 'order'
      ? orderStatusConfig[status as OrderStatus]
      : paymentStatusConfig[status as PaymentStatus];

  if (!config) {
    return null;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium',
        config.bg,
        config.text,
        className
      )}
    >
      {config.label}
    </span>
  );
}

export default StatusBadge;
