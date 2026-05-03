'use client';

import { useState, useEffect } from 'react';
import {
  Star,
  Search,
  Filter,
  RefreshCw,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Shield,
  Lock,
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useReviews } from '@/src/hooks/useReviews';
import { useAuthStore } from '@/src/stores/authStore';

export default function ManagerReviewsPage() {
  const { user } = useAuthStore();
  const isManager = user?.role === 'MANAGER';
  const isAdmin = user?.role === 'ADMIN';
  const canModerateReviews = isManager || isAdmin;

  const {
    reviews,
    isLoading,
    isAuthenticated,
    fetchAllReviews,
    moderateReview,
    clearError,
  } = useReviews();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRating, setFilterRating] = useState('all');

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllReviews({ page: 1, limit: 20 });
    }
  }, [isAuthenticated, fetchAllReviews]);

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  const handleModerate = async (reviewId: string, isVisible: boolean) => {
    await moderateReview(reviewId, { isVisible });
  };

  if (isLoading && !reviews) {
    return <AdministratorsLoader />;
  }

  // Accès réservé aux gestionnaires et administrateurs
  if (!canModerateReviews) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[60vh] space-y-4'>
        <div className='bg-red-100 p-4 rounded-full'>
          <Shield className='h-16 w-16 text-red-600' />
        </div>
        <h2 className='text-2xl font-bold text-gray-900'>Accès Réservé</h2>
        <p className='text-gray-600 text-center max-w-md'>
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          gestionnaires et administrateurs peuvent modérer les avis.
        </p>
        <div className='flex items-center space-x-2 text-sm text-gray-500'>
          <Lock className='h-4 w-4' />
          <span>Rôle requis: MANAGER ou ADMIN</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className='flex items-center justify-center h-96'>
        <div className='text-center text-gray-500'>
          <AlertCircle className='h-12 w-12 mx-auto mb-4 text-gray-300' />
          <p>Vous devez être connecté</p>
        </div>
      </div>
    );
  }

  const filteredReviews =
    reviews?.filter(review => {
      const matchesSearch =
        review.comment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${review.userFirstName} ${review.userLastName}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      const matchesRating =
        filterRating === 'all' || review.rating === parseInt(filterRating);
      return matchesSearch && matchesRating;
    }) || [];

  const averageRating = reviews?.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Mes Avis</h1>
          <p className='text-gray-600'>Gérez les avis de vos produits</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button
            variant='outline'
            onClick={() => fetchAllReviews({ page: 1, limit: 20 })}
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Avis
            </CardTitle>
            <MessageSquare className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {reviews?.length || 0}
            </div>
            <p className='text-sm text-gray-600'>Avis reçus</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Note Moyenne
            </CardTitle>
            <Star className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {averageRating.toFixed(1)}
            </div>
            <div className='flex items-center space-x-1'>
              {getRatingStars(Math.round(averageRating))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              5 étoiles
            </CardTitle>
            <ThumbsUp className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {reviews?.filter(r => r.rating === 5).length || 0}
            </div>
            <p className='text-sm text-gray-600'>Avis positifs</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle>Liste des Avis</CardTitle>
            <div className='flex items-center space-x-2'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10 w-64'
                />
              </div>
              <Select value={filterRating} onValueChange={setFilterRating}>
                <SelectTrigger className='w-40'>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous</SelectItem>
                  <SelectItem value='5'>5 étoiles</SelectItem>
                  <SelectItem value='4'>4 étoiles</SelectItem>
                  <SelectItem value='3'>3 étoiles</SelectItem>
                  <SelectItem value='2'>2 étoiles</SelectItem>
                  <SelectItem value='1'>1 étoile</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredReviews.length > 0 ? (
            <div className='space-y-4'>
              {filteredReviews.map(review => (
                <div
                  key={review.id}
                  className='p-4 border rounded-lg hover:bg-gray-50 transition-colors'
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-3 mb-2'>
                        <span className='font-medium text-gray-900'>
                          {review.userFirstName} {review.userLastName}
                        </span>
                        <div className='flex items-center space-x-1'>
                          {getRatingStars(review.rating)}
                        </div>
                        {review.isVisible ? (
                          <Badge variant='success' size='sm'>
                            <CheckCircle className='h-3 w-3 mr-1' />
                            Visible
                          </Badge>
                        ) : (
                          <Badge variant='warning' size='sm'>
                            <AlertCircle className='h-3 w-3 mr-1' />
                            Masqué
                          </Badge>
                        )}
                      </div>
                      <p className='text-sm text-gray-600 mb-2'>
                        {review.comment}
                      </p>
                      <p className='text-xs text-gray-500'>
                        ID Produit: {review.productId}
                      </p>
                    </div>
                    <div className='flex items-center space-x-2'>
                      {!review.isVisible && (
                        <>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => handleModerate(review.id, true)}
                          >
                            <ThumbsUp className='h-4 w-4' />
                          </Button>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => handleModerate(review.id, false)}
                          >
                            <ThumbsDown className='h-4 w-4' />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <MessageSquare className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun avis trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
