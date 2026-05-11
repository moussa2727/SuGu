'use client';

import { Minus, Plus, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useCart } from '@/hooks/useCart';
import type { CartItem as CartItemType } from '@/types/cart';

interface CartItemProps {
  item: CartItemType;
  className?: string;
}

export function CartItem({ item, className }: CartItemProps) {
  // ✅ Utilisation directe du hook useCart
  const { updateCartItem, removeFromCart, isLoading } = useCart();
  
  const isUpdating = isLoading;

  const handleIncrement = async () => {
    if (item.quantity < 100) {
      await updateCartItem(item.id, { quantity: item.quantity + 1 });
    }
  };

  const handleDecrement = async () => {
    if (item.quantity > 1) {
      await updateCartItem(item.id, { quantity: item.quantity - 1 });
    }
  };

  const handleRemove = async () => {
    await removeFromCart(item.id);
  };

  return (
    <div className={cn('bg-white rounded-xl border border-gray-100 p-4 space-y-4', className)}>
      {/* Header with status */}
      <div className='flex items-start justify-between gap-4'>
        <div className='flex items-start gap-4 flex-1 min-w-0'>
          {/* Product Image */}
          <div className='w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0'>
            {item.productImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.productImage}
                alt={item.productName}
                className='w-full h-full object-cover'
              />
            ) : (
              <div className='w-full h-full flex items-center justify-center'>
                <span className='text-2xl opacity-30'>📦</span>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className='flex-1 min-w-0'>
            <h3 className='font-medium text-gray-900 truncate'>
              {item.productName}
            </h3>
            <p className='text-sm text-gray-500 mt-1'>
              {item.unitPrice.toFixed(2)} €
            </p>

            {/* Warnings */}
            {(item.priceChanged || item.isUnavailable || item.stockChanged) && (
              <div className='flex items-center gap-1.5 mt-2 text-xs text-orange-600'>
                <AlertTriangle className='h-3.5 w-3.5' />
                {item.isUnavailable && <span>Produit indisponible</span>}
                {item.priceChanged && <span>Prix modifié</span>}
                {item.stockChanged && <span>Stock insuffisant</span>}
              </div>
            )}
          </div>
        </div>

        {/* Remove Button */}
        <Button
          variant='ghost'
          size='icon'
          onClick={handleRemove}
          disabled={isUpdating}
          className='text-gray-400 hover:text-red-500 hover:bg-red-50'
        >
          {isUpdating ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <Trash2 className='h-4 w-4' />
          )}
        </Button>
      </div>

      {/* Quantity and Subtotal */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-1 bg-gray-50 rounded-lg p-1'>
          <button
            onClick={handleDecrement}
            disabled={item.quantity <= 1 || isUpdating}
            className='w-8 h-8 rounded-md flex items-center justify-center hover:bg-white transition-colors disabled:opacity-50'
          >
            <Minus className='h-3.5 w-3.5' />
          </button>
          <span className='w-10 text-center text-sm font-medium'>
            {item.quantity}
          </span>
          <button
            onClick={handleIncrement}
            disabled={item.quantity >= 100 || isUpdating}
            className='w-8 h-8 rounded-md flex items-center justify-center hover:bg-white transition-colors disabled:opacity-50'
          >
            <Plus className='h-3.5 w-3.5' />
          </button>
        </div>

        <div className='text-right'>
          <p className='font-semibold text-gray-900'>
            {item.subtotal.toFixed(2)} €
          </p>
          {item.priceChanged && (
            <p className='text-xs text-gray-400 line-through'>
              {(item.currentPrice * item.quantity).toFixed(2)} €
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default CartItem;