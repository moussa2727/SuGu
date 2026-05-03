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
import { ProductGrid } from '@/src/components/products/ProductGrid';
import { ReviewForm, ReviewList } from '@/src/components/reviews';
import { Button } from '@/src/components/ui/button';
import { useFavorites } from '@/src/hooks/useFavorites';
import { useReviews } from '@/src/hooks/useReviews';
import { cn } from '@/src/lib/utils';
import { productsService } from '@/src/services/products.service';
import { useAuthStoreHook } from '@/src/stores/authStore';
import { ProductResponse } from '@/src/types/products.types';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default function ProductPage({ params }: ProductPageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const { favorites, toggleFavorite } = useFavorites();
  const { user } = useAuthStoreHook();
  const {
    getProductReviews,
    getProductRatingSummary,
    hasReviewed,
    createReview,
    updateReview,
  } = useReviews();

  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [ratingSummary, setRatingSummary] = useState<any>(null);
  const [userHasReviewed, setUserHasReviewed] = useState(false);
  const [existingReview, setExistingReview] = useState<any>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const response = await productsService.getProductBySlug(slug);
        if (response.data) {
          setProduct(response.data);

          // Fetch reviews and rating summary
          const [reviewsRes, ratingRes, hasReviewedRes] = await Promise.all([
            getProductReviews(response.data.id),
            getProductRatingSummary(response.data.id),
            user
              ? hasReviewed(response.data.id)
              : Promise.resolve({ data: { hasReviewed: false } }),
          ]);

          if (reviewsRes.data) setReviews(reviewsRes.data);
          if (ratingRes.data) setRatingSummary(ratingRes.data);
          if (hasReviewedRes.data) {
            setUserHasReviewed(hasReviewedRes.data.hasReviewed);
            const reviewId = (hasReviewedRes.data as any).reviewId;
            if (reviewId) {
              const existing = reviewsRes.data?.find(
                (r: any) => r.id === reviewId
              );
              if (existing) setExistingReview(existing);
            }
          }

          // Fetch related products from same category
          if (response.data.categoryId) {
            const relatedRes = await productsService.getAllProducts({
              categoryId: response.data.categoryId,
              limit: 4,
            });
            if (relatedRes.data?.data) {
              setRelatedProducts(
                (relatedRes.data.data as ProductResponse[]).filter(
                  (p: ProductResponse) => p.id !== response.data?.id
                )
              );
            }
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
  }, [slug, user, getProductReviews, getProductRatingSummary, hasReviewed]);

  const isFavorite = product ? favorites.includes(product.id) : false;
  const displayPrice = product?.discountPrice ?? product?.price;
  const hasDiscount =
    product?.discountPrice !== null &&
    product?.discountPrice !== undefined &&
    product.discountPrice < product.price;

  const handleAddToCart = () => {
    console.log('Add to cart:', product?.name, 'qty:', quantity);
  };

  const handleToggleFavorite = () => {
    if (product) {
      toggleFavorite(product.id);
    }
  };

  const handleReviewSubmit = async (data: {
    rating: number;
    title?: string;
    comment?: string;
  }) => {
    if (!product) return;

    const result = existingReview
      ? await updateReview(existingReview.id, data)
      : await createReview({ productId: product.id, ...data });

    if (result.error) {
      console.error('Error submitting review:', result.error);
      alert(result.error);
    } else {
      setShowReviewForm(false);
      // Refresh reviews
      const reviewsRes = await getProductReviews(product.id);
      if (reviewsRes.data) setReviews(reviewsRes.data);
      const ratingRes = await getProductRatingSummary(product.id);
      if (ratingRes.data) setRatingSummary(ratingRes.data);
      setUserHasReviewed(true);
      if (result.data) setExistingReview(result.data);
    }
  };

  if (loading) {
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
                          star <= Math.round(product.averageRating)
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
                  onClick={handleToggleFavorite}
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
            <div className='mb-6'>
              <ReviewForm
                productId={product.id}
                existingReview={existingReview}
                onSubmit={handleReviewSubmit}
                onCancel={() => setShowReviewForm(false)}
              />
            </div>
          )}

          <ReviewList
            reviews={reviews}
            averageRating={ratingSummary?.averageRating}
            totalReviews={ratingSummary?.totalReviews}
            distribution={ratingSummary?.distribution}
          />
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
              onToggleFavorite={p => toggleFavorite(p.id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
