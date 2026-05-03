'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingCart, AlertTriangle, ChevronLeft } from 'lucide-react';
import { CartItem } from '@/src/components/cart/CartItem';
import { CartSummary } from '@/src/components/cart/CartSummary';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { useCart } from '@/src/hooks/useCart';
import { useAuthStore } from '@/src/stores/authStore';

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    cart,
    itemCount,
    hasItems,
    isLoading,
    error,
    fetchCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    checkout,
  } = useCart();

  useEffect(() => {
    if (user) {
      fetchCart();
    }
  }, [user, fetchCart]);

  const handleQuantityChange = async (itemId: string, quantity: number) => {
    const result = await updateQuantity(itemId, quantity);
    if (result.error) {
      console.error('Error updating quantity:', result.error);
    }
  };

  const handleRemove = async (itemId: string) => {
    const result = await removeFromCart(itemId);
    if (result.error) {
      console.error('Error removing item:', result.error);
    }
  };

  const handleClear = async () => {
    if (confirm('Voulez-vous vraiment vider votre panier ?')) {
      const result = await clearCart();
      if (result.error) {
        console.error('Error clearing cart:', result.error);
      }
    }
  };

  const handleCheckout = async () => {
    const result = await checkout();
    if (result.error) {
      console.error('Error during checkout:', result.error);
    } else if (result.data) {
      router.push(`/orders/${result.data.orderId}`);
    }
  };

  if (!user) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <ShoppingCart className='h-16 w-16 mx-auto text-gray-300 mb-4' />
          <h1 className='text-xl font-semibold text-gray-900 mb-2'>
            Connectez-vous pour voir votre panier
          </h1>
          <p className='text-gray-500 mb-4'>
            Vous devez être connecté pour accéder à votre panier.
          </p>
          <Button onClick={() => router.push('/auth/connexion')}>
            Se connecter
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading && !cart) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='animate-pulse space-y-4'>
            <div className='h-8 bg-gray-200 rounded w-1/4' />
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
              <div className='lg:col-span-2 space-y-4'>
                {[1, 2, 3].map(i => (
                  <div key={i} className='h-32 bg-gray-200 rounded-xl' />
                ))}
              </div>
              <div className='h-64 bg-gray-200 rounded-xl' />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='flex items-center gap-4 mb-8'>
          <button
            onClick={() => router.back()}
            className='text-gray-500 hover:text-gray-700'
          >
            <ChevronLeft className='h-5 w-5' />
          </button>
          <div>
            <h1 className='text-2xl font-bold text-gray-900'>Mon panier</h1>
            <p className='text-sm text-gray-500'>
              {itemCount} article{itemCount !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {error && (
          <Alert variant='destructive' className='mb-6'>
            <AlertTriangle className='h-4 w-4' />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!hasItems ? (
          <div className='text-center py-16'>
            <ShoppingCart className='h-16 w-16 mx-auto text-gray-300 mb-4' />
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>
              Votre panier est vide
            </h2>
            <p className='text-gray-500 mb-6'>
              Ajoutez des produits pour commencer vos achats.
            </p>
            <Button onClick={() => router.push('/products')}>
              Voir les produits
            </Button>
          </div>
        ) : cart ? (
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
            <div className='lg:col-span-2 space-y-4'>
              {cart.items.map(item => (
                <CartItem
                  key={item.id}
                  item={item}
                  onQuantityChange={handleQuantityChange}
                  onRemove={handleRemove}
                  updating={isLoading}
                />
              ))}
            </div>

            <div className='lg:col-span-1'>
              <div className='lg:sticky lg:top-24'>
                <CartSummary
                  cart={cart}
                  onCheckout={handleCheckout}
                  onClear={handleClear}
                  checkoutLoading={isLoading}
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
