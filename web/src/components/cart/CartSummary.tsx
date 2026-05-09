'use client';

import { ShoppingCart, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CartItem, CartResponse } from '@/types/cart';

interface CartSummaryProps {
  cart: CartResponse;
  onCheckout: () => void;
  onClear: () => void;
  checkoutLoading?: boolean;
  className?: string;
}

export function CartSummary({
  cart,
  onCheckout,
  onClear,
  checkoutLoading,
  className,
}: CartSummaryProps) {
  const hasIssues = cart.items.some(
    (    item:CartItem) => item.isUnavailable || item.stockChanged
  );
  const canCheckout = cart.items.length > 0 && !hasIssues;

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-100 p-6 space-y-6',
        className
      )}
    >
      <h3 className='font-semibold text-gray-900'>Récapitulatif</h3>

      {/* Items Count */}
      <div className='flex items-center justify-between text-sm'>
        <span className='text-gray-500'>Articles ({cart.totalItems})</span>
        <span className='font-medium text-gray-900'>
          {cart.totalAmount.toFixed(2)} €
        </span>
      </div>

      {/* Subtotal */}
      <div className='flex items-center justify-between text-sm'>
        <span className='text-gray-500'>Sous-total</span>
        <span className='font-medium text-gray-900'>
          {cart.totalAmount.toFixed(2)} €
        </span>
      </div>

      {/* Shipping */}
      <div className='flex items-center justify-between text-sm'>
        <span className='text-gray-500'>Livraison</span>
        <span className='font-medium text-green-600'>Offerte</span>
      </div>

      {/* Divider */}
      <div className='border-t border-gray-100' />

      {/* Total */}
      <div className='flex items-center justify-between'>
        <span className='font-semibold text-gray-900'>Total</span>
        <span className='text-xl font-bold text-gray-900'>
          {cart.totalAmount.toFixed(2)} €
        </span>
      </div>

      {/* Warning if issues */}
      {hasIssues && (
        <div className='flex items-start gap-2 p-3 bg-orange-50 rounded-lg text-sm text-orange-700'>
          <AlertTriangle className='h-4 w-4 shrink-0 mt-0.5' />
          <p>
            Certains articles ne sont plus disponibles. Veuillez les retirer
            avant de commander.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className='space-y-3'>
        <Button
          size='lg'
          className='w-full bg-gray-900 hover:bg-gray-800'
          onClick={onCheckout}
          disabled={!canCheckout || checkoutLoading}
        >
          <ShoppingCart className='h-5 w-5 mr-2' />
          {checkoutLoading ? 'Traitement...' : 'Commander'}
        </Button>

        {cart.items.length > 0 && (
          <Button
            variant='ghost'
            size='sm'
            className='w-full text-gray-500 hover:text-gray-700'
            onClick={onClear}
          >
            Vider le panier
          </Button>
        )}
      </div>
    </div>
  );
}

export default CartSummary;
