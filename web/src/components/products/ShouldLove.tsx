'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { ProductGrid } from '@/src/components/products/ProductGrid';
import { Button } from '@/src/components/ui/button';
import { useFavorites } from '@/src/hooks/useFavorites';
import { cn } from '@/src/lib/utils';
import { ProductResponse } from '@/src/types/products.types';

interface ShouldLoveProps {
  title?: string;
  subtitle?: string;
  products?: ProductResponse[];
  loading?: boolean;
  maxProducts?: number;
  className?: string;
  onAddToCart?: (product: ProductResponse, quantity: number) => void;
}

export function ShouldLove({
  title = 'Vous allez aimer',
  subtitle,
  products = [],
  loading = false,
  maxProducts = 8,
  className,
  onAddToCart,
}: ShouldLoveProps) {
  const router = useRouter();
  const { favorites, toggleFavorite } = useFavorites();
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 4;

  const displayProducts = products.slice(0, maxProducts);
  const totalPages = Math.ceil(displayProducts.length / itemsPerPage);
  const currentProducts = displayProducts.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage
  );

  const handlePrev = () => setCurrentPage(p => Math.max(0, p - 1));
  const handleNext = () => setCurrentPage(p => Math.min(totalPages - 1, p + 1));

  const handleToggleFavorite = (product: ProductResponse) => {
    toggleFavorite(product.id);
  };

  if (loading) {
    return (
      <div className={cn('py-8', className)}>
        <div className='flex items-center gap-2 mb-6'>
          <Sparkles className='w-5 h-5 text-gray-900' />
          <h2 className='text-lg font-semibold text-gray-900'>{title}</h2>
        </div>
        <ProductGrid products={[]} columns={4} loading />
      </div>
    );
  }

  if (displayProducts.length === 0) {
    return null;
  }

  return (
    <div className={cn('py-8', className)}>
      <div className='flex items-center justify-between mb-6'>
        <div className='flex items-center gap-2'>
          <Sparkles className='w-5 h-5 text-gray-900' />
          <div>
            <h2 className='text-lg font-semibold text-gray-900'>{title}</h2>
            {subtitle && <p className='text-sm text-gray-500'>{subtitle}</p>}
          </div>
        </div>
        {totalPages > 1 && (
          <div className='flex items-center gap-1'>
            <Button
              variant='outline'
              size='icon'
              className='h-8 w-8'
              onClick={handlePrev}
              disabled={currentPage === 0}
            >
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <span className='text-sm text-gray-500 px-2'>
              {currentPage + 1}/{totalPages}
            </span>
            <Button
              variant='outline'
              size='icon'
              className='h-8 w-8'
              onClick={handleNext}
              disabled={currentPage >= totalPages - 1}
            >
              <ChevronRight className='h-4 w-4' />
            </Button>
          </div>
        )}
      </div>

      <ProductGrid
        products={currentProducts}
        columns={4}
        favoriteIds={favorites}
        onAddToCart={onAddToCart}
        onToggleFavorite={handleToggleFavorite}
      />
    </div>
  );
}

export default ShouldLove;
