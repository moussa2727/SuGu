'use client';

import { Heart, ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
  variant?: 'default' | 'compact' | 'horizontal';
  showActions?: boolean;
  showFavoriteButton?: boolean;
  isFavorite?: boolean;
  onAddToCart?: (product: Product, quantity: number) => void;
  onToggleFavorite?: () => void;
  onClick?: () => void;
}

export function ProductCard({
  product,
  variant = 'default',
  showActions = true,
  showFavoriteButton = true,
  isFavorite = false,
  onAddToCart,
  onToggleFavorite,
  onClick,
}: ProductCardProps) {
  const router = useRouter();

  const handleCardClick = () => {
    if (onClick) {
      onClick();
    } else {
      router.push(`/products/${product.id}`);
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart?.(product, 1);
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite?.();
  };

  // Styles selon la variante
  const variantStyles = {
    default: {
      container: 'bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group',
      image: 'relative aspect-square',
      content: 'p-4',
      title: 'font-semibold text-gray-900 mb-1 line-clamp-1',
      price: 'text-lg font-bold text-gray-900',
    },
    compact: {
      container: 'bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer group',
      image: 'relative aspect-square',
      content: 'p-3',
      title: 'font-medium text-gray-900 mb-1 line-clamp-1 text-sm',
      price: 'text-base font-bold text-gray-900',
    },
    horizontal: {
      container: 'bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group flex',
      image: 'relative w-32 h-32 flex-shrink-0',
      content: 'p-4 flex-1',
      title: 'font-semibold text-gray-900 mb-1 line-clamp-2',
      price: 'text-lg font-bold text-gray-900',
    },
  };

  const styles = variantStyles[variant];

  // URL de l'image
  const imageUrl = product.photoUrl || '/images/placeholder.jpg';

  return (
    <div 
      className={styles.container}
      onClick={handleCardClick}
    >
      {/* Image */}
      <div className={styles.image}>
        <Image
          src={imageUrl}
          alt={product.name}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        
        {/* Bouton favori */}
        {showFavoriteButton && onToggleFavorite && (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "absolute top-2 right-2 h-8 w-8 rounded-full bg-white/80 backdrop-blur-sm hover:bg-white transition-colors z-10",
              isFavorite && "text-red-500"
            )}
            onClick={handleToggleFavorite}
          >
            <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
          </Button>
        )}

        {/* Badge rupture de stock */}
        {product.stockQuantity === 0 && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
            <span className="text-white font-semibold px-3 py-1 bg-red-600 rounded-full text-sm">
              Rupture
            </span>
          </div>
        )}
      </div>

      {/* Contenu */}
      <div className={styles.content}>
        <h3 className={styles.title}>
          {product.name}
        </h3>
        
        {variant === 'default' && product.description && (
          <p className="text-sm text-gray-500 mb-2 line-clamp-2">
            {product.description}
          </p>
        )}

        <div className="flex items-center justify-between mt-2">
          <span className={styles.price}>
            {product.price?.toLocaleString() || 0} FCFA
          </span>
          
          {/* Bouton ajouter au panier */}
          {showActions && product.stockQuantity > 0 && onAddToCart && (
            <Button
              size="sm"
              className="gap-2 bg-gray-900 hover:bg-gray-800"
              onClick={handleAddToCart}
            >
              <ShoppingCart className="h-4 w-4" />
              {variant === 'default' && 'Ajouter'}
            </Button>
          )}
        </div>

        {/* Variante horizontale : bouton voir détails */}
        {variant === 'horizontal' && (
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full gap-2"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/products/${product.id}`);
            }}
          >
            Voir détails
          </Button>
        )}
      </div>
    </div>
  );
}

export default ProductCard;