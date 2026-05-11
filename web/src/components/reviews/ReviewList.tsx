'use client';

import { Star, ThumbsUp, User, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Review } from '@/types/review';

interface ReviewListProps {
  reviews: Review[];
  averageRating?: number;
  totalReviews?: number;
  distribution?: Record<number, number>;
  loading?: boolean;
  className?: string;
  onLike?: (reviewId: string) => Promise<void>;
}

export function ReviewList({
  reviews,
  averageRating,
  totalReviews,
  distribution,
  loading,
  className,
  onLike,
}: ReviewListProps) {
  const formatDate = (date: string | Date) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    if (firstName) return firstName[0].toUpperCase();
    return 'U';
  };

  const handleLike = async (reviewId: string) => {
    if (onLike) {
      await onLike(reviewId);
    }
  };

  if (loading) {
    return (
      <div className={cn('space-y-4', className)}>
        {[1, 2, 3].map(i => (
          <div
            key={i}
            className='bg-white rounded-xl border border-gray-100 p-6 animate-pulse'
          >
            <div className='h-4 bg-gray-200 rounded w-1/4 mb-3' />
            <div className='h-3 bg-gray-200 rounded w-3/4 mb-2' />
            <div className='h-3 bg-gray-200 rounded w-1/2' />
          </div>
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className={cn('text-center py-8', className)}>
        <Star className='h-12 w-12 mx-auto text-gray-300 mb-3' />
        <p className='text-gray-500'>Aucun avis pour le moment</p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Rating Summary */}
      {(averageRating !== undefined || totalReviews !== undefined) && (
        <div className='bg-white rounded-xl border border-gray-100 p-6'>
          <div className='flex items-center gap-8'>
            <div className='text-center'>
              <p className='text-4xl font-bold text-gray-900'>
                {averageRating?.toFixed(1) || '0'}
              </p>
              <div className='flex items-center gap-1 justify-center mt-1'>
                <Star className='h-4 w-4 fill-amber-400 text-amber-400' />
              </div>
              <p className='text-sm text-gray-500 mt-1'>
                {totalReviews || 0} avis
              </p>
            </div>

            {distribution && (
              <div className='flex-1 space-y-2'>
                {[5, 4, 3, 2, 1].map(star => {
                  const count = distribution[star] || 0;
                  const percentage = totalReviews
                    ? (count / totalReviews) * 100
                    : 0;
                  return (
                    <div key={star} className='flex items-center gap-2'>
                      <span className='text-sm text-gray-600 w-12'>
                        {star} étoiles
                      </span>
                      <div className='flex-1 h-2 bg-gray-100 rounded-full overflow-hidden'>
                        <div
                          className='h-full bg-amber-400 rounded-full'
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className='text-sm text-gray-500 w-8 text-right'>
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reviews */}
      <div className='space-y-4'>
        {reviews.map(review => (
          <div
            key={review.id}
            className='bg-white rounded-xl border border-gray-100 p-6'
          >
            <div className='flex items-start gap-4'>
              {/* Avatar */}
              <div className='w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center shrink-0'>
                <span className='text-sm font-medium text-gray-600'>
                  {getInitials(review.userFirstName, review.userLastName)}
                </span>
              </div>

              {/* Content */}
              <div className='flex-1 min-w-0'>
                <div className='flex items-center justify-between mb-2'>
                  <div>
                    <p className='font-medium text-gray-900'>
                      {review.userFirstName} {review.userLastName}
                    </p>
                    <div className='flex items-center gap-2 mt-1'>
                      <div className='flex items-center gap-0.5'>
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star
                            key={star}
                            className={cn(
                              'h-3.5 w-3.5',
                              star <= review.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-gray-200 text-gray-200'
                            )}
                          />
                        ))}
                      </div>
                      {review.isVerified && (
                        <span className='text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full'>
                          Achat vérifié
                        </span>
                      )}
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    <Calendar className='h-3 w-3 text-gray-400' />
                    <p className='text-xs text-gray-400'>
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                </div>

                {review.title && (
                  <h4 className='font-medium text-gray-900 mb-1'>
                    {review.title}
                  </h4>
                )}

                {review.comment && (
                  <p className='text-sm text-gray-600 line-clamp-3'>
                    {review.comment}
                  </p>
                )}

                <div className='flex items-center gap-4 mt-3'>
                  <button
                    onClick={() => handleLike(review.id)}
                    className='flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors'
                  >
                    <ThumbsUp className='h-4 w-4' />
                    <span>{review.likeCount}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ReviewList;