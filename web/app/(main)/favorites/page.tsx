'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, ChevronLeft, ShoppingCart } from 'lucide-react';
import { ProductGrid } from '@/components/products/ProductGrid';
import { Button } from '@/components/ui/button';
import { useFavorites } from '@/hooks/useFavorites';
import { useProduct } from '@/hooks/useProduct';
import { useCart } from '@/hooks/useCart';
import { toast } from 'sonner';
import type { Product } from '@/types/product';

export default function FavoritesPage() {
  const router = useRouter();
  const { favorites, removeFavorite } = useFavorites();
  const { fetchProducts, products, isLoading: productsLoading } = useProduct();
  const { addToCart, isLoading: cartLoading } = useCart();
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);

  // Récupérer les produits
  useEffect(() => {
    if (favorites.length > 0) {
      fetchProducts({ limit: 100 });
    }
  }, [favorites, fetchProducts]);

  // Filtrer les favoris
  useEffect(() => {
    if (products.length > 0 && favorites.length > 0) {
      setFavoriteProducts(products.filter(p => favorites.includes(p.id)));
    } else {
      setFavoriteProducts([]);
    }
  }, [products, favorites]);

  // Action d'ajout au panier
  const handleAddToCart = useCallback(async (product: Product, quantity: number) => {
    try {
      if (product.stockQuantity < quantity) {
        toast.error(`Stock insuffisant`, {
          description: `Il ne reste que ${product.stockQuantity} exemplaire(s) de "${product.name}"`,
        });
        return;
      }

      const result = await addToCart({
        productId: product.id,
        quantity,
      });

      if (result) {
        toast.success(`Ajouté au panier`, {
          description: `${quantity} × ${product.name} a été ajouté à votre panier`,
          action: {
            label: 'Voir',
            onClick: () => router.push('/cart'),
          },
        });
      }
    } catch (error) {
      toast.error(`Erreur`, {
        description: error instanceof Error ? error.message : "Impossible d'ajouter au panier",
      });
    }
  }, [addToCart, router]);

  // Supprimer un favori avec toast
  const handleRemoveFavorite = useCallback((productId: string, productName: string) => {
    removeFavorite(productId);
    toast.success(`Retiré des favoris`, {
      description: `${productName} a été retiré de vos favoris`,
    });
  }, [removeFavorite]);

  // Ajouter tous les favoris au panier
  const handleAddAllToCart = useCallback(async () => {
    let successCount = 0;
    let errorCount = 0;

    for (const product of favoriteProducts) {
      if (product.stockQuantity > 0) {
        try {
          await addToCart({
            productId: product.id,
            quantity: 1,
          });
          successCount++;
        } catch {
          errorCount++;
        }
      } else {
        errorCount++;
      }
    }

    if (successCount > 0) {
      toast.success(`Ajout en masse`, {
        description: `${successCount} produit(s) ajouté(s) au panier${errorCount > 0 ? `, ${errorCount} non ajouté(s)` : ''}`,
      });
    } else if (errorCount > 0) {
      toast.error(`Erreur`, {
        description: "Aucun produit n'a pu être ajouté au panier",
      });
    }
  }, [favoriteProducts, addToCart]);

  const isLoading = productsLoading || cartLoading;

  if (isLoading && favoriteProducts.length === 0) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto" />
          <p className='text-gray-500 mt-4'>Chargement de vos favoris...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='flex items-center justify-between mb-8'>
          <div className='flex items-center gap-4'>
            <button 
              onClick={() => router.back()} 
              className='text-gray-500 hover:text-gray-700 transition-colors'
              aria-label="Retour"
            >
              <ChevronLeft className='h-5 w-5' />
            </button>
            <div className='flex items-center gap-2'>
              <Heart className='h-6 w-6 text-red-500 fill-red-500' />
              <h1 className='text-2xl font-bold text-gray-900'>Mes favoris</h1>
              <span className='text-sm text-gray-500'>({favoriteProducts.length})</span>
            </div>
          </div>
          
          {/* Bouton "Tout ajouter au panier" */}
          {favoriteProducts.length > 0 && (
            <Button
              onClick={handleAddAllToCart}
              disabled={cartLoading}
              variant="outline"
              className="gap-2"
            >
              {cartLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              Tout ajouter au panier
            </Button>
          )}
        </div>

        {/* Contenu */}
        {favoriteProducts.length === 0 ? (
          <div className='text-center py-16'>
            <Heart className='h-16 w-16 mx-auto text-gray-300 mb-4' />
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>Aucun favori</h2>
            <p className='text-gray-500 mb-6'>Ajoutez des produits à vos favoris pour les retrouver facilement</p>
            <Button onClick={() => router.push('/products')} className='bg-gray-900 hover:bg-gray-800'>
              Découvrir les produits
            </Button>
          </div>
        ) : (
          <ProductGrid
            products={favoriteProducts}
            columns={4}
            showActions={true}
            showFavoriteButton={true}
            onAddToCart={handleAddToCart}
            onRemoveFavorite={handleRemoveFavorite}
          />
        )}
      </div>
    </div>
  );
}