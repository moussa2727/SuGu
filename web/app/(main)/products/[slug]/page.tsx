'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import {
  Star,
  Heart,
  ShoppingCart,
  ChevronLeft,
  Minus,
  Plus,
  Check,
  Truck,
  Shield,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductGrid } from '@/components/products/ProductGrid';
import { useAuthStore } from '@/stores/auth.store';
import { useProductStore } from '@/stores/product.store';
import { useReviewStore } from '@/stores/review.store';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/product';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default function ProductPage({ params }: ProductPageProps) {
  const { slug } = use(params);
  const router = useRouter();
  
  // Stores existants
  const { user } = useAuthStore();
  const { 
    products: allProducts, 
    fetchProducts, 
    isLoading: productsLoading 
  } = useProductStore();
  const {
    reviews,
    ratingSummary,
    fetchProductReviews,
    fetchRatingSummary,
    createReview,
    updateReview,
    isLoading: reviewsLoading,
  } = useReviewStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [userHasReviewed, setUserHasReviewed] = useState(false);
  const [existingReview, setExistingReview] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  // Favoris - stockage local simple
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('favorites');
    if (stored) {
      setFavorites(JSON.parse(stored));
    }
  }, []);

  const toggleFavorite = (productId: string) => {
    const newFavorites = favorites.includes(productId)
      ? favorites.filter(id => id !== productId)
      : [...favorites, productId];
    setFavorites(newFavorites);
    localStorage.setItem('favorites', JSON.stringify(newFavorites));
  };

  // Fonction wrapper pour ProductGrid (prend un objet Product)
  const handleToggleFavorite = (product: Product) => {
    toggleFavorite(product.id);
  };

  // Vérifier si l'utilisateur a déjà donné son avis
  const checkUserHasReviewed = async (productId: string, userId: string) => {
    const existing = reviews.find(r => r.userId === userId);
    if (existing) {
      setUserHasReviewed(true);
      setExistingReview(existing);
      setReviewRating(existing.rating);
      setReviewTitle(existing.title || '');
      setReviewComment(existing.comment || '');
    } else {
      setUserHasReviewed(false);
      setExistingReview(null);
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        await fetchProducts({ page: 1, limit: 100 });
        
        const foundProduct = allProducts.find(p => p.slug === slug);
        if (foundProduct) {
          setProduct(foundProduct);

          // Fetch reviews
          await fetchProductReviews(foundProduct.id);
          await fetchRatingSummary(foundProduct.id);
          
          if (user) {
            await checkUserHasReviewed(foundProduct.id, user.id);
          }

          // Fetch related products
          if (foundProduct.categoryId) {
            await fetchProducts({
              categoryId: foundProduct.categoryId,
              limit: 5,
            });
            const related = allProducts
              .filter(p => p.categoryId === foundProduct.categoryId && p.id !== foundProduct.id)
              .slice(0, 4);
            setRelatedProducts(related);
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchProduct();
    }
  }, [slug, user, fetchProducts, fetchProductReviews, fetchRatingSummary]);

  const isFavorite = product ? favorites.includes(product.id) : false;
  const displayPrice = product?.discountPrice ?? product?.price;
  const hasDiscount =
    product?.discountPrice !== null &&
    product?.discountPrice !== undefined &&
    (product.discountPrice || 0) < (product?.price || 0);

  const handleAddToCart = () => {
    console.log('Add to cart:', product?.name, 'qty:', quantity);
  };

  const handleReviewSubmit = async () => {
    if (!product) return;

    const reviewData = {
      rating: reviewRating,
      title: reviewTitle || undefined,
      comment: reviewComment || undefined,
    };

    let result;
    if (existingReview) {
      result = await updateReview(existingReview.id, reviewData);
    } else {
      result = await createReview({
        productId: product.id,
        ...reviewData,
      });
    }

    if (result === null) {
      alert('Erreur lors de l\'envoi de l\'avis');
    } else {
      setShowReviewForm(false);
      await fetchProductReviews(product.id);
      await fetchRatingSummary(product.id);
      setUserHasReviewed(true);
      if (result) {
        setExistingReview(result);
        setReviewRating(result.rating);
        setReviewTitle(result.title || '');
        setReviewComment(result.comment || '');
      }
    }
  };

  if (loading || productsLoading) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='animate-pulse'>
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
              <div className='aspect-square bg-gray-200 rounded-2xl' />
              <div className='space-y-4'>
                <div className='h-4 bg-gray-200 rounded w-1/4' />
                <div className='h-8 bg-gray-200 rounded w-3/4' />
                <div className='h-6 bg-gray-200 rounded w-1/4' />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900 mb-2'>
            Produit non trouvé
          </h1>
          <p className='text-gray-500 mb-4'>
            Ce produit n'existe plus ou a été supprimé.
          </p>
          <Button onClick={() => router.push('/products')}>
            <ChevronLeft className='h-4 w-4 mr-2' />
            Retour aux produits
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Breadcrumb */}
        <button
          onClick={() => router.back()}
          className='flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6'
        >
          <ChevronLeft className='h-4 w-4' />
          Retour
        </button>

        {/* Product Details */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12'>
          {/* Images */}
          <div className='space-y-4'>
            <div className='aspect-square bg-white rounded-2xl overflow-hidden border border-gray-100'>
              {!imageError && product.photoUrl ? (
                <img
                  src={product.photoUrl}
                  alt={product.name}
                  className='w-full h-full object-cover'
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className='w-full h-full flex items-center justify-center bg-gray-50'>
                  <span className='text-8xl opacity-30'>📦</span>
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className='space-y-6'>
            {product.categoryName && (
              <p className='text-sm font-medium text-gray-500'>
                {product.categoryName}
              </p>
            )}

            <h1 className='text-2xl lg:text-3xl font-bold text-gray-900'>
              {product.name}
            </h1>

            {product.reference && (
              <p className='text-sm text-gray-500'>Réf: {product.reference}</p>
            )}

            {/* Rating */}
            {product.averageRating !== undefined &&
              product.averageRating > 0 && (
                <div className='flex items-center gap-2'>
                  <div className='flex items-center gap-0.5'>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star
                        key={star}
                        className={cn(
                          'h-5 w-5',
                          star <= Math.round(product.averageRating || 0)
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-gray-200 text-gray-200'
                        )}
                      />
                    ))}
                  </div>
                  <span className='text-sm text-gray-600'>
                    {product.averageRating.toFixed(1)} (
                    {product.reviewCount || 0} avis)
                  </span>
                </div>
              )}

            {/* Price */}
            <div className='flex items-baseline gap-3'>
              <span className='text-3xl font-bold text-gray-900'>
                {displayPrice?.toFixed(2)} €
              </span>
              {hasDiscount && (
                <>
                  <span className='text-lg text-gray-400 line-through'>
                    {product.price.toFixed(2)} €
                  </span>
                  {product.discount && (
                    <span className='px-2 py-1 bg-red-500 text-white text-sm font-semibold rounded-full'>
                      -{product.discount}%
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Stock */}
            <div className='flex items-center gap-2'>
              {product.isOutOfStock ? (
                <span className='flex items-center gap-1.5 text-orange-600'>
                  <span className='w-2 h-2 bg-orange-500 rounded-full' />
                  Rupture de stock
                </span>
              ) : (
                <span className='flex items-center gap-1.5 text-green-600'>
                  <Check className='w-4 h-4' />
                  En stock
                </span>
              )}
            </div>

            {/* Add to Cart */}
            {!product.isOutOfStock && (
              <div className='flex items-center gap-3 pt-2'>
                <div className='flex items-center gap-1 bg-gray-100 rounded-lg p-1'>
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className='w-10 h-10 rounded-md flex items-center justify-center hover:bg-white transition-colors'
                  >
                    <Minus className='h-4 w-4' />
                  </button>
                  <span className='w-12 text-center font-semibold'>
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className='w-10 h-10 rounded-md flex items-center justify-center hover:bg-white transition-colors'
                  >
                    <Plus className='h-4 w-4' />
                  </button>
                </div>
                <Button
                  size='lg'
                  className='flex-1 bg-gray-900 hover:bg-gray-800'
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className='h-5 w-5 mr-2' />
                  Ajouter au panier
                </Button>
                <Button
                  size='lg'
                  variant='outline'
                  onClick={() => product && toggleFavorite(product.id)}
                >
                  <Heart
                    className={cn(
                      'h-5 w-5',
                      isFavorite && 'fill-red-500 text-red-500'
                    )}
                  />
                </Button>
              </div>
            )}

            {/* Benefits */}
            <div className='grid grid-cols-3 gap-4 pt-4 border-t border-gray-100'>
              <div className='text-center'>
                <Truck className='h-5 w-5 mx-auto mb-1 text-gray-400' />
                <p className='text-xs text-gray-500'>
                  Livraison
                  <br />
                  offerte
                </p>
              </div>
              <div className='text-center'>
                <Shield className='h-5 w-5 mx-auto mb-1 text-gray-400' />
                <p className='text-xs text-gray-500'>
                  Garantie
                  <br />2 ans
                </p>
              </div>
              <div className='text-center'>
                <RotateCcw className='h-5 w-5 mx-auto mb-1 text-gray-400' />
                <p className='text-xs text-gray-500'>
                  Retours
                  <br />
                  30 jours
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div className='mb-12'>
            <h2 className='text-lg font-semibold text-gray-900 mb-4'>
              Description
            </h2>
            <div className='bg-white rounded-xl border border-gray-100 p-6'>
              <p className='text-gray-600 whitespace-pre-wrap'>
                {product.description}
              </p>
            </div>
          </div>
        )}

        {/* Reviews */}
        <div className='mb-12'>
          <div className='flex items-center justify-between mb-6'>
            <h2 className='text-lg font-semibold text-gray-900'>
              Avis clients
            </h2>
            {user && !userHasReviewed && (
              <Button
                variant='outline'
                onClick={() => setShowReviewForm(!showReviewForm)}
              >
                {showReviewForm ? 'Annuler' : 'Donner mon avis'}
              </Button>
            )}
          </div>

          {showReviewForm && (
            <div className='mb-6 p-6 bg-white rounded-xl border border-gray-100'>
              <h3 className='font-medium mb-4'>
                {existingReview ? 'Modifier mon avis' : 'Donner mon avis'}
              </h3>
              <div className='space-y-4'>
                <div>
                  <label className='block text-sm font-medium mb-2'>Note</label>
                  <div className='flex gap-2'>
                    {[1, 2, 3, 4, 5].map(r => (
                      <button
                        key={r}
                        type='button'
                        onClick={() => setReviewRating(r)}
                        className='p-1 focus:outline-none'
                      >
                        <Star
                          className={cn(
                            'h-8 w-8',
                            r <= reviewRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-gray-200 text-gray-200'
                          )}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className='block text-sm font-medium mb-2'>Titre (optionnel)</label>
                  <input
                    type='text'
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                    placeholder='Résumé de votre avis'
                  />
                </div>
                <div>
                  <label className='block text-sm font-medium mb-2'>Commentaire (optionnel)</label>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={4}
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                    placeholder='Partagez votre expérience...'
                  />
                </div>
                <div className='flex gap-3'>
                  <Button onClick={handleReviewSubmit}>
                    {existingReview ? 'Mettre à jour' : 'Publier'}
                  </Button>
                  <Button variant='outline' onClick={() => setShowReviewForm(false)}>
                    Annuler
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className='space-y-4'>
            {reviews.length === 0 && !reviewsLoading && (
              <p className='text-gray-500 text-center py-8'>
                Aucun avis pour ce produit. Soyez le premier à donner votre avis !
              </p>
            )}
            {reviews.map((review: any) => (
              <div key={review.id} className='bg-white rounded-xl border border-gray-100 p-4'>
                <div className='flex items-center gap-2 mb-2'>
                  <div className='flex gap-0.5'>
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star
                        key={s}
                        className={cn(
                          'h-4 w-4',
                          s <= review.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-gray-200 text-gray-200'
                        )}
                      />
                    ))}
                  </div>
                  {review.title && (
                    <span className='font-medium text-gray-900'>{review.title}</span>
                  )}
                </div>
                {review.comment && (
                  <p className='text-gray-600 text-sm'>{review.comment}</p>
                )}
                <div className='flex items-center gap-2 mt-2'>
                  <p className='text-xs text-gray-400'>
                    {review.userFirstName && review.userLastName
                      ? `${review.userFirstName} ${review.userLastName}`
                      : 'Client'}
                  </p>
                  <span className='text-xs text-gray-300'>•</span>
                  <p className='text-xs text-gray-400'>
                    {new Date(review.createdAt).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div>
            <h2 className='text-lg font-semibold text-gray-900 mb-6'>
              Produits similaires
            </h2>
            <ProductGrid
              products={relatedProducts}
              columns={4}
              favoriteIds={favorites}
              onToggleFavorite={handleToggleFavorite}
            />
          </div>
        )}
      </div>
    </div>
  );
}