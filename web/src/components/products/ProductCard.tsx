'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Heart, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
  variant?: 'default' | 'compact' | 'horizontal';
  showActions?: boolean;
  showCategory?: boolean;
  className?: string;
  isFavorite?: boolean;
  onAddToCart?: (product: Product, quantity: number) => void;
  onToggleFavorite?: (product: Product) => void;
}

export function ProductCard({
  product,
  variant = 'default',
  showActions = true,
  showCategory = false,
  className,
  isFavorite = false,
  onAddToCart,
  onToggleFavorite,
}: ProductCardProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [localFavorite, setLocalFavorite] = useState(isFavorite);
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleClick = () => router.push(`/products/${product.slug}`);

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLocalFavorite(!localFavorite);
    onToggleFavorite?.(product);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart?.(product, quantity);
    setQuantity(1);
  };

  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount =
    product.discountPrice !== null && 
    product.discountPrice !== undefined && 
    (product.discountPrice || 0) < (product.price || 0);

  const renderDefault = () => (
    <div
      onClick={handleClick}
      className={cn(
        'group bg-white rounded-2xl overflow-hidden cursor-pointer',
        'border border-gray-100 hover:border-gray-200',
        'hover:shadow-xl hover:shadow-gray-100/50',
        'transition-all duration-300 ease-out',
        className
      )}
    >
      <div className='relative aspect-square bg-gray-50 overflow-hidden'>
        {!imageError && product.photoUrl ? (
          <img
            src={product.photoUrl}
            alt={product.name}
            className={cn(
              'w-full h-full object-cover transition-all duration-500',
              imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105',
              'group-hover:scale-110'
            )}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className='w-full h-full flex items-center justify-center bg-linear-to-br from-gray-50 to-gray-100'>
            <span className='text-5xl opacity-30'>📦</span>
          </div>
        )}

        {hasDiscount && product.discount && (
          <div className='absolute top-3 left-3 px-2.5 py-1 bg-red-500 text-white text-xs font-semibold rounded-full'>
            -{product.discount}%
          </div>
        )}

        {product.isOutOfStock && (
          <div className='absolute inset-0 bg-white/80 flex items-center justify-center'>
            <span className='px-4 py-1.5 bg-gray-900 text-white text-sm font-medium rounded-full'>
              Rupture de stock
            </span>
          </div>
        )}

        {showActions && !product.isOutOfStock && (
          <button
            onClick={handleFavorite}
            className={cn(
              'absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center',
              'bg-white/90 backdrop-blur-sm shadow-sm',
              'opacity-0 group-hover:opacity-100 transition-all duration-200',
              'hover:scale-110 active:scale-95',
              localFavorite ? 'opacity-100' : ''
            )}
          >
            <Heart
              className={cn(
                'w-4 h-4',
                localFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'
              )}
            />
          </button>
        )}
      </div>

      <div className='p-4 space-y-3'>
        {showCategory && product.categoryName && (
          <p className='text-xs text-gray-500 font-medium'>
            {product.categoryName}
          </p>
        )}

        <h3 className='font-semibold text-gray-900 line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors'>
          {product.name}
        </h3>

        {product.averageRating !== undefined && product.averageRating > 0 && (
          <div className='flex items-center gap-1.5'>
            <div className='flex items-center gap-0.5'>
              {[1, 2, 3, 4, 5].map(star => (
                <Star
                  key={star}
                  className={cn(
                    'w-3.5 h-3.5',
                    star <= Math.round(product.averageRating || 0)
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-gray-200 text-gray-200'
                  )}
                />
              ))}
            </div>
            <span className='text-xs text-gray-500'>
              {product.averageRating.toFixed(1)} ({product.reviewCount || 0})
            </span>
          </div>
        )}

        <div className='flex items-baseline gap-2'>
          <span className='text-xl font-bold text-gray-900'>
            {displayPrice?.toFixed(2)} €
          </span>
          {hasDiscount && (
            <span className='text-sm text-gray-400 line-through'>
              {product.price.toFixed(2)} €
            </span>
          )}
        </div>

        {showActions && !product.isOutOfStock && (
          <div className='flex items-center gap-2 pt-1'>
            <div className='flex items-center gap-1 bg-gray-50 rounded-lg p-1'>
              <button
                onClick={e => {
                  e.stopPropagation();
                  setQuantity(Math.max(1, quantity - 1));
                }}
                className='w-7 h-7 rounded-md flex items-center justify-center hover:bg-white hover:shadow-sm transition-all'
              >
                <span className='text-gray-600'>−</span>
              </button>
              <span className='w-8 text-center text-sm font-medium'>
                {quantity}
              </span>
              <button
                onClick={e => {
                  e.stopPropagation();
                  setQuantity(quantity + 1);
                }}
                className='w-7 h-7 rounded-md flex items-center justify-center hover:bg-white hover:shadow-sm transition-all'
              >
                <span className='text-gray-600'>+</span>
              </button>
            </div>
            <Button
              size='sm'
              className='flex-1 bg-gray-900 hover:bg-gray-800'
              onClick={handleAddToCart}
            >
              <ShoppingCart className='w-4 h-4 mr-1.5' />
              Ajouter
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  const renderCompact = () => (
    <div
      onClick={handleClick}
      className='flex gap-3 p-3 bg-white rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all cursor-pointer'
    >
      <div className='w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0'>
        {!imageError && product.photoUrl ? (
          <img
            src={product.photoUrl}
            alt={product.name}
            className='w-full h-full object-cover'
            onError={() => setImageError(true)}
          />
        ) : (
          <div className='w-full h-full flex items-center justify-center'>
            <span className='text-2xl opacity-30'>📦</span>
          </div>
        )}
      </div>
      <div className='flex-1 min-w-0'>
        <h4 className='font-medium text-gray-900 truncate'>{product.name}</h4>
        {product.averageRating !== undefined && product.averageRating > 0 && (
          <div className='flex items-center gap-1 mt-1'>
            <Star className='h-3 w-3 fill-amber-400 text-amber-400' />
            <span className='text-xs text-gray-500'>
              {product.averageRating.toFixed(1)}
            </span>
          </div>
        )}
        <p className='font-bold text-gray-900 mt-1'>
          {displayPrice?.toFixed(2)} €
        </p>
      </div>
    </div>
  );

  const renderHorizontal = () => (
    <div
      onClick={handleClick}
      className='flex gap-4 p-4 bg-white rounded-2xl border border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all cursor-pointer'
    >
      <div className='w-28 h-28 bg-gray-50 rounded-xl overflow-hidden shrink-0'>
        {!imageError && product.photoUrl ? (
          <img
            src={product.photoUrl}
            alt={product.name}
            className='w-full h-full object-cover'
            onError={() => setImageError(true)}
          />
        ) : (
          <div className='w-full h-full flex items-center justify-center'>
            <span className='text-3xl opacity-30'>📦</span>
          </div>
        )}
      </div>
      <div className='flex-1'>
        {product.categoryName && (
          <p className='text-xs text-gray-500 font-medium'>
            {product.categoryName}
          </p>
        )}
        <h4 className='font-semibold text-gray-900 mt-0.5'>{product.name}</h4>
        {product.averageRating !== undefined && product.averageRating > 0 && (
          <div className='flex items-center gap-1 mt-1'>
            <Star className='h-3.5 w-3.5 fill-amber-400 text-amber-400' />
            <span className='text-xs text-gray-500'>
              {product.averageRating.toFixed(1)} ({product.reviewCount || 0})
            </span>
          </div>
        )}
        <div className='flex items-center justify-between mt-2'>
          <div className='flex items-baseline gap-1.5'>
            <span className='text-lg font-bold text-gray-900'>
              {displayPrice?.toFixed(2)} €
            </span>
            {hasDiscount && (
              <span className='text-sm text-gray-400 line-through'>
                {product.price.toFixed(2)} €
              </span>
            )}
          </div>
          {showActions && !product.isOutOfStock && (
            <Button
              size='sm'
              className='bg-gray-900 hover:bg-gray-800'
              onClick={e => {
                e.stopPropagation();
                onAddToCart?.(product, 1);
              }}
            >
              <ShoppingCart className='w-4 h-4 mr-1' />
              Ajouter
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className={className}>
      {variant === 'compact' && renderCompact()}
      {variant === 'horizontal' && renderHorizontal()}
      {variant === 'default' && renderDefault()}
    </div>
  );
}

export default ProductCard;