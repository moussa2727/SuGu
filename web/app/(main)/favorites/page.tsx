'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, ChevronLeft } from 'lucide-react';
import { ProductGrid } from '@/src/components/products/ProductGrid';
import { Button } from '@/src/components/ui/button';
import { useFavorites } from '@/src/hooks/useFavorites';
import { productsService } from '@/src/services/products.service';
import { ProductResponse } from '@/src/types/products.types';

export default function FavoritesPage() {
  const router = useRouter();
  const { favorites, toggleFavorite } = useFavorites();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFavoriteProducts = async () => {
      if (favorites.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const response = await productsService.getAllProducts({
          limit: 100,
        });

        if (response.data?.data) {
          const favoriteProducts = (
            response.data.data as ProductResponse[]
          ).filter((product: ProductResponse) =>
            favorites.includes(product.id)
          );
          setProducts(favoriteProducts);
        }
      } catch (error) {
        console.error('Error fetching favorite products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFavoriteProducts();
  }, [favorites]);

  const handleToggleFavorite = (product: ProductResponse) => {
    toggleFavorite(product.id);
  };

  const handleAddToCart = (product: ProductResponse, quantity: number) => {
    console.log('Add to cart:', product.name, 'qty:', quantity);
  };

  if (loading) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='animate-pulse space-y-4'>
            <div className='h-8 bg-gray-200 rounded w-1/4' />
            <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6'>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <div
                  key={i}
                  className='aspect-square bg-gray-200 rounded-2xl'
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='flex items-center gap-4 mb-8'>
          <button
            onClick={() => router.back()}
            className='text-gray-500 hover:text-gray-700'
          >
            <ChevronLeft className='h-5 w-5' />
          </button>
          <div className='flex items-center gap-2'>
            <Heart className='h-6 w-6 text-red-500 fill-red-500' />
            <div>
              <h1 className='text-2xl font-bold text-gray-900'>Mes favoris</h1>
              <p className='text-sm text-gray-500'>
                {products.length} article{products.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {products.length === 0 ? (
          <div className='text-center py-16'>
            <Heart className='h-16 w-16 mx-auto text-gray-300 mb-4' />
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>
              Aucun favori
            </h2>
            <p className='text-gray-500 mb-6'>
              Ajoutez des produits à vos favoris pour les retrouver facilement.
            </p>
            <Button onClick={() => router.push('/products')}>
              Voir les produits
            </Button>
          </div>
        ) : (
          <ProductGrid
            products={products}
            columns={4}
            favoriteIds={favorites}
            onAddToCart={handleAddToCart}
            onToggleFavorite={handleToggleFavorite}
          />
        )}
      </div>
    </div>
  );
}
