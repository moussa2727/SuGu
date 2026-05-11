// components/orders/OrderFilters.tsx
'use client';

import { useState, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { OrderStatus, PaymentStatus, OrderQueryParams } from '@/types/order';

interface OrderFiltersProps {
  onFilterChange: (filters: Partial<OrderQueryParams>) => void;
  initialFilters?: Partial<OrderQueryParams>;
  className?: string;
}

export function OrderFilters({
  onFilterChange,
  initialFilters = {},
  className,
}: OrderFiltersProps) {
  const [status, setStatus] = useState<string>(initialFilters.status || '');
  const [paymentStatus, setPaymentStatus] = useState<string>(initialFilters.paymentStatus || '');
  const [search, setSearch] = useState('');

  const handleStatusChange = useCallback((value: string) => {
    const newStatus = value === 'all' ? '' : value as OrderStatus;
    setStatus(newStatus);
    onFilterChange({ 
      status: newStatus || undefined,
      page: 1 
    });
  }, [onFilterChange]);

  const handlePaymentStatusChange = useCallback((value: string) => {
    const newStatus = value === 'all' ? '' : value as PaymentStatus;
    setPaymentStatus(newStatus);
    onFilterChange({ 
      paymentStatus: newStatus || undefined,
      page: 1 
    });
  }, [onFilterChange]);

  const handleSearchSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    onFilterChange({ 
      clientId: search || undefined,
      page: 1 
    });
  }, [search, onFilterChange]);

  const handleClearFilters = useCallback(() => {
    setStatus('');
    setPaymentStatus('');
    setSearch('');
    onFilterChange({ page: 1 });
  }, [onFilterChange]);

  const hasFilters = status || paymentStatus || search;

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap gap-3">
        {/* Recherche par client */}
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Rechercher par ID client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </form>

        {/* Filtre statut commande */}
        <Select value={status || 'all'} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Statut commande" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value={OrderStatus.PENDING}>En attente</SelectItem>
            <SelectItem value={OrderStatus.CONFIRMED}>Confirmée</SelectItem>
            <SelectItem value={OrderStatus.SHIPPED}>Expédiée</SelectItem>
            <SelectItem value={OrderStatus.DELIVERED}>Livrée</SelectItem>
            <SelectItem value={OrderStatus.CANCELLED}>Annulée</SelectItem>
          </SelectContent>
        </Select>

        {/* Filtre statut paiement */}
        <Select value={paymentStatus || 'all'} onValueChange={handlePaymentStatusChange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Statut paiement" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les paiements</SelectItem>
            <SelectItem value={PaymentStatus.PENDING}>En attente</SelectItem>
            <SelectItem value={PaymentStatus.PAID}>Payé</SelectItem>
            <SelectItem value={PaymentStatus.FAILED}>Échoué</SelectItem>
            <SelectItem value={PaymentStatus.REFUNDED}>Remboursé</SelectItem>
          </SelectContent>
        </Select>

        {/* Bouton clear filters */}
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="text-gray-500"
          >
            <X className="h-4 w-4 mr-1" />
            Effacer
          </Button>
        )}
      </div>
    </div>
  );
}

export default OrderFilters;