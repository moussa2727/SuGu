// components/products/ProductGrid.tsx - Version corrigée
'use client';

import { Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProductCard } from './ProductCard';
import type { Product } from '@/types/product';
import { useFavorites } from '@/hooks/useFavorites';

interface ProductGridProps {
  products: Product[];
  variant?: 'default' | 'compact' | 'horizontal';
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  showActions?: boolean;
  showFavoriteButton?: boolean; // ✅ Changé : showCategory -> showFavoriteButton
  className?: string;
  loading?: boolean;
  emptyMessage?: string;
  onProductClick?: (product: Product) => void;
  onAddToCart?: (product: Product, quantity: number) => void;
  onRemoveFavorite?: (productId: string, productName: string) => void;
}

export function ProductGrid({
  products,
  variant = 'default',
  columns = 4,
  showActions = true,
  showFavoriteButton = true, // ✅ Changé : showCategory -> showFavoriteButton
  className,
  loading = false,
  emptyMessage = 'Aucun produit trouvé',
  onProductClick,
  onAddToCart,
  onRemoveFavorite,
}: ProductGridProps) {
  // Utilisation du hook useFavorites
  const { toggleFavorite, isFavorite } = useFavorites();

  // Gestionnaire pour le toggle des favoris
  const handleToggleFavorite = (productId: string, productName: string) => {
    // Si on a un callback externe, on l'utilise (pour la confirmation, etc.)
    if (onRemoveFavorite && isFavorite(productId)) {
      onRemoveFavorite(productId, productName);
    }
    // Sinon, on utilise directement le toggle du store
    if (!onRemoveFavorite) {
      toggleFavorite(productId);
    }
  };

  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5',
    6: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6',
  };

  if (loading) {
    return (
      <div className={cn('grid gap-6', gridCols[columns], className)}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className='bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse'
          >
            <div className='aspect-square bg-gray-200' />
            <div className='p-4 space-y-3'>
              <div className='h-4 bg-gray-200 rounded w-1/3' />
              <div className='h-5 bg-gray-200 rounded w-3/4' />
              <div className='h-4 bg-gray-200 rounded w-1/2' />
              <div className='h-6 bg-gray-200 rounded w-1/4' />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className={cn('text-center py-12', className)}>
        <div className='text-6xl mb-4 flex items-center justify-center'>
          <Package className='w-8 h-8 text-gray-400' />
        </div>
        <p className='text-gray-500 text-lg'>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('grid gap-6', gridCols[columns], className)}>
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          variant={variant}
          showActions={showActions}
          showFavoriteButton={showFavoriteButton}
          isFavorite={isFavorite(product.id)}
          onAddToCart={onAddToCart}
          onToggleFavorite={() => handleToggleFavorite(product.id, product.name)}
          onClick={onProductClick ? () => onProductClick(product) : undefined}
        />
      ))}
    </div>
  );
}

export default ProductGrid;