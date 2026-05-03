'use client';

import { Package } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { ProductResponse } from '@/src/types/products.types';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: ProductResponse[];
  variant?: 'default' | 'compact' | 'horizontal';
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  showActions?: boolean;
  showCategory?: boolean;
  className?: string;
  loading?: boolean;
  emptyMessage?: string;
  favoriteIds?: string[];
  onProductClick?: (product: ProductResponse) => void;
  onAddToCart?: (product: ProductResponse, quantity: number) => void;
  onToggleFavorite?: (product: ProductResponse) => void;
}

export function ProductGrid({
  products,
  variant = 'default',
  columns = 4,
  showActions = true,
  showCategory = false,
  className,
  loading = false,
  emptyMessage = 'Aucun produit trouvé',
  favoriteIds = [],
  onProductClick,
  onAddToCart,
  onToggleFavorite,
}: ProductGridProps) {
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
          showCategory={showCategory}
          isFavorite={favoriteIds.includes(product.id)}
          onAddToCart={onAddToCart}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </div>
  );
}

export default ProductGrid;
