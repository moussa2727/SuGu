'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingBag, ChevronLeft, AlertTriangle } from 'lucide-react';
import { CartItem } from '@/components/cart/CartItem';
import { CartSummary } from '@/components/cart/CartSummary';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';

export default function CartPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { cart, fetchCart, isLoading, error } = useCart();

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  // 1. Gestion de l'authentification
  if (!isAuthenticated) {
    return (
      <div className='min-h-[60vh] flex items-center justify-center'>
        <div className='text-center'>
          <ShoppingBag className='h-16 w-16 mx-auto text-gray-300 mb-4' />
          <h1 className='text-xl font-semibold mb-2'>Connectez-vous pour voir votre panier</h1>
          <Button onClick={() => router.push('/auth/connexion')}>Se connecter</Button>
        </div>
      </div>
    );
  }

  // 2. État de chargement (Skeletons de la Version 2)
  if (isLoading && !cart) {
    return <CartSkeleton />;
  }

  const hasItems = cart && cart.items && cart.items.length > 0;

  return (
    <div className='min-h-screen bg-gray-50/50'>
      <div className='max-w-6xl mx-auto px-4 py-8'>
        {/* Header */}
        <div className='flex items-center gap-4 mb-8'>
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ChevronLeft className='h-5 w-5' />
          </Button>
          <div>
            <h1 className='text-2xl font-bold text-gray-900'>Mon panier</h1>
            <p className='text-sm text-gray-500'>
              {cart?.totalItems ?? 0} article{cart?.totalItems !== 1 ? 's' : ''}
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
          <div className='text-center py-16 bg-white rounded-2xl border border-dashed'>
            <ShoppingBag className='h-16 w-16 mx-auto text-gray-300 mb-4' />
            <h2 className='text-xl font-semibold mb-2'>Votre panier est vide</h2>
            <Link href="/products">
              <Button variant="outline">Voir les produits</Button>
            </Link>
          </div>
        ) : (
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
            {/* Liste des items - Pas de props si CartItem utilise useCart() */}
            <div className='lg:col-span-2 space-y-4'>
              {cart.items.map(item => (
                <CartItem key={item.id} item={item} />
              ))}
            </div>

            {/* Résumé - Pas de props si CartSummary utilise useCart() */}
            <div className='lg:col-span-1'>
              <div className='sticky top-24'>
                <CartSummary />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Composant Skeleton pour un meilleur design pendant le chargement
function CartSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}