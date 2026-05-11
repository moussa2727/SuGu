'use client';

import { useState } from 'react';
import { Star, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface ReviewFormProps {
  productId: string;
  existingReview?: {
    id: string;
    rating: number;
    title?: string;
    comment?: string;
  };
  onSubmit: (data: {
    rating: number;
    title?: string;
    comment?: string;
  }) => Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
  className?: string;
}

export function ReviewForm({
  productId,
  existingReview,
  onSubmit,
  onCancel,
  loading: externalLoading,
  className,
}: ReviewFormProps) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [title, setTitle] = useState(existingReview?.title || '');
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [hoveredRating, setHoveredRating] = useState(0);
  const [internalLoading, setInternalLoading] = useState(false);

  const isLoading = externalLoading || internalLoading;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (rating === 0) {
      alert('Veuillez sélectionner une note');
      return;
    }

    setInternalLoading(true);
    try {
      await onSubmit({
        rating,
        title: title || undefined,
        comment: comment || undefined,
      });
    } finally {
      setInternalLoading(false);
    }
  };

  const handleRatingClick = (star: number) => {
    setRating(star);
  };

  return (
    <Card className={cn('border-gray-100', className)}>
      <form onSubmit={handleSubmit} className='p-6 space-y-4'>
        <div className='flex items-center justify-between'>
          <h3 className='font-semibold text-gray-900'>
            {existingReview ? 'Modifier votre avis' : 'Donner votre avis'}
          </h3>
          {onCancel && (
            <Button type='button' variant='ghost' size='icon' onClick={onCancel}>
              <X className='h-4 w-4' />
            </Button>
          )}
        </div>

        {/* Rating */}
        <div>
          <Label>Note</Label>
          <div className='flex items-center gap-1 mt-2'>
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type='button'
                onClick={() => handleRatingClick(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className='transition-transform hover:scale-110'
              >
                <Star
                  className={cn(
                    'h-6 w-6',
                    star <= (hoveredRating || rating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-gray-200 text-gray-200'
                  )}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div>
          <Label htmlFor='title'>Titre (optionnel)</Label>
          <Input
            id='title'
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder='Excellent produit'
            maxLength={150}
          />
        </div>

        {/* Comment */}
        <div>
          <Label htmlFor='comment'>Commentaire (optionnel)</Label>
          <Textarea
            id='comment'
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder='Partagez votre expérience avec ce produit...'
            rows={4}
            maxLength={2000}
          />
        </div>

        <Button
          type='submit'
          disabled={isLoading}
          className='w-full bg-gray-900 hover:bg-gray-800'
        >
          <Send className='h-4 w-4 mr-2' />
          {isLoading ? 'Envoi...' : existingReview ? 'Mettre à jour' : 'Publier'}
        </Button>
      </form>
    </Card>
  );
}

export default ReviewForm;