'use client';

import { useState, useEffect } from 'react';
import {
  Star,
  Search,
  Filter,
  CheckCircle,
  Clock,
  Trash2,
  RefreshCw,
  Eye,
  Edit,
  Shield,
  TrendingUp,
  AlertTriangle,
  ThumbsUp,
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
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

export default function AdminReviewsPage() {
  const {
    reviews,
    total,
    isLoading,
    isAdmin,
    fetchAllReviews,
    getReviewById: getReviewByIdHook,
    updateReview,
    deleteReview,
    moderateReview,
    setSelectedReview: setSelectedReviewStore,
  } = useReviews();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRating, setFilterRating] = useState('all');
  const [filterVisibility, setFilterVisibility] = useState('all');
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showModerateModal, setShowModerateModal] = useState(false);
  const [editData, setEditData] = useState<any>({});
  const [moderateData, setModerateData] = useState({
    isVisible: true,
    isVerified: false,
  });
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    if (isAdmin) {
      fetchAllReviews({ page, limit });
    }
  }, [isAdmin, page, limit]);

  const getRatingStars = (rating: number) => {
    return Array(5)
      .fill(0)
      .map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
        />
      ));
  };

  const getVisibilityColor = (isVisible: boolean) => {
    return isVisible ? 'success' : 'secondary';
  };

  const getVisibilityLabel = (isVisible: boolean) => {
    return isVisible ? 'Visible' : 'Masqué';
  };

  const getVerifiedColor = (isVerified: boolean) => {
    return isVerified ? 'success' : 'secondary';
  };

  const getVerifiedLabel = (isVerified: boolean) => {
    return isVerified ? 'Vérifié' : 'Non vérifié';
  };

  const filteredReviews =
    reviews?.filter(review => {
      const matchesSearch =
        review.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        review.comment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        review.userFirstName
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        review.userLastName?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRating =
        filterRating === 'all' || review.rating === parseInt(filterRating);
      const matchesVisibility =
        filterVisibility === 'all' ||
        (filterVisibility === 'visible' && review.isVisible) ||
        (filterVisibility === 'hidden' && !review.isVisible);
      return matchesSearch && matchesRating && matchesVisibility;
    }) || [];

  const handleModerate = async () => {
    if (!selectedReviewId) return;
    await moderateReview(selectedReviewId, moderateData);
    setShowModerateModal(false);
    setSelectedReviewId(null);
    setModerateData({ isVisible: true, isVerified: false });
    fetchAllReviews({ page, limit });
  };

  const handleDelete = async (reviewId: string) => {
    await deleteReview(reviewId);
    setShowDeleteModal(false);
    setSelectedReviewId(null);
    fetchAllReviews({ page, limit });
  };

  const handleUpdate = async () => {
    if (!selectedReviewId) return;
    await updateReview(selectedReviewId, editData);
    setShowEditModal(false);
    setSelectedReviewId(null);
    setEditData({});
    fetchAllReviews({ page, limit });
  };

  const handleView = async (reviewId: string) => {
    const result = await getReviewByIdHook(reviewId);
    if (result.data) {
      setSelectedReviewStore(result.data);
      setShowViewModal(true);
    }
  };

  const openModerateModal = (reviewId: string) => {
    const review = reviews?.find(r => r.id === reviewId);
    if (review) {
      setSelectedReviewId(reviewId);
      setModerateData({
        isVisible: review.isVisible,
        isVerified: review.isVerified,
      });
      setShowModerateModal(true);
    }
  };

  const openEditModal = (reviewId: string) => {
    const review = reviews?.find(r => r.id === reviewId);
    if (review) {
      setSelectedReviewId(reviewId);
      setEditData({ title: review.title, comment: review.comment });
      setShowEditModal(true);
    }
  };

  const openDeleteModal = (reviewId: string) => {
    setSelectedReviewId(reviewId);
    setShowDeleteModal(true);
  };

  const getReviewByIdLocal = (reviewId: string) => {
    return reviews?.find(r => r.id === reviewId);
  };

  const getAverageRating = () => {
    if (!reviews || reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  };

  const getRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews?.forEach(r => {
      distribution[r.rating as keyof typeof distribution]++;
    });
    return distribution;
  };

  if (isLoading && !reviews) {
    return <AdministratorsLoader />;
  }

  if (!isAdmin) {
    return (
      <div className='flex items-center justify-center h-96'>
        <div className='text-center text-gray-500'>
          <Shield className='h-12 w-12 mx-auto mb-4 text-gray-300' />
          <p>Accès réservé aux administrateurs</p>
        </div>
      </div>
    );
  }

  const ratingDistribution = getRatingDistribution();

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Avis Clients</h1>
          <p className='text-gray-600'>Gérez et modérez les avis clients</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button
            variant='outline'
            onClick={() => fetchAllReviews({ page, limit })}
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Avis
            </CardTitle>
            <Star className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>{total || 0}</div>
            <p className='text-sm text-gray-600'>Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Note Moyenne
            </CardTitle>
            <TrendingUp className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {getAverageRating()}/5
            </div>
            <p className='text-sm text-gray-600'>Moyenne</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              5 Étoiles
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {ratingDistribution[5]}
            </div>
            <p className='text-sm text-gray-600'>Excellent</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              À Modérer
            </CardTitle>
            <AlertTriangle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {reviews?.filter(r => !r.isVisible).length || 0}
            </div>
            <p className='text-sm text-gray-600'>En attente</p>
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
                  <SelectItem value='all'>Toutes notes</SelectItem>
                  <SelectItem value='5'>5 étoiles</SelectItem>
                  <SelectItem value='4'>4 étoiles</SelectItem>
                  <SelectItem value='3'>3 étoiles</SelectItem>
                  <SelectItem value='2'>2 étoiles</SelectItem>
                  <SelectItem value='1'>1 étoile</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={filterVisibility}
                onValueChange={setFilterVisibility}
              >
                <SelectTrigger className='w-40'>
                  <Eye className='h-4 w-4 mr-2' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous</SelectItem>
                  <SelectItem value='visible'>Visibles</SelectItem>
                  <SelectItem value='hidden'>Masqués</SelectItem>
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
                  className={`p-4 border rounded-lg hover:bg-gray-50 transition-colors ${
                    !review.isVisible ? 'bg-yellow-50 border-yellow-200' : ''
                  }`}
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-3 mb-2'>
                        <div className='flex space-x-1'>
                          {getRatingStars(review.rating)}
                        </div>
                        <span className='font-medium text-gray-900'>
                          {review.title}
                        </span>
                        <span className='text-sm text-gray-500'>
                          {review.userFirstName} {review.userLastName}
                        </span>
                        <Badge
                          variant={getVisibilityColor(review.isVisible)}
                          size='sm'
                        >
                          {getVisibilityLabel(review.isVisible)}
                        </Badge>
                        <Badge
                          variant={getVerifiedColor(review.isVerified)}
                          size='sm'
                        >
                          {getVerifiedLabel(review.isVerified)}
                        </Badge>
                      </div>
                      <p className='text-sm text-gray-600 mb-2 line-clamp-2'>
                        {review.comment}
                      </p>
                      <div className='flex items-center space-x-4 text-sm text-gray-500'>
                        <span className='flex items-center'>
                          <Clock className='h-3 w-3 mr-1' />
                          {new Date(review.createdAt).toLocaleDateString(
                            'fr-FR'
                          )}
                        </span>
                        <span className='flex items-center'>
                          <ThumbsUp className='h-3 w-3 mr-1' />
                          {review.likes} likes
                        </span>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2 ml-4'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleView(review.id)}
                      >
                        <Eye className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => openEditModal(review.id)}
                      >
                        <Edit className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => openModerateModal(review.id)}
                      >
                        <Shield className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='destructive'
                        size='sm'
                        onClick={() => openDeleteModal(review.id)}
                      >
                        <Trash2 className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <Star className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun avis trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>

      {showViewModal && selectedReviewId && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Détails de l avis</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              {getReviewByIdLocal(selectedReviewId) && (
                <>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Client</p>
                    <p className='font-medium'>
                      {getReviewByIdLocal(selectedReviewId)?.userFirstName}{' '}
                      {getReviewByIdLocal(selectedReviewId)?.userLastName}
                    </p>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Note</p>
                    <div className='flex space-x-1'>
                      {getRatingStars(
                        getReviewByIdLocal(selectedReviewId)?.rating || 0
                      )}
                    </div>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Titre</p>
                    <p className='font-medium'>
                      {getReviewByIdLocal(selectedReviewId)?.title}
                    </p>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Commentaire</p>
                    <p className='font-medium'>
                      {getReviewByIdLocal(selectedReviewId)?.comment}
                    </p>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Statut</p>
                    <div className='flex space-x-2'>
                      <Badge
                        variant={getVisibilityColor(
                          getReviewByIdLocal(selectedReviewId)?.isVisible ||
                            false
                        )}
                      >
                        {getVisibilityLabel(
                          getReviewByIdLocal(selectedReviewId)?.isVisible ||
                            false
                        )}
                      </Badge>
                      <Badge
                        variant={getVerifiedColor(
                          getReviewByIdLocal(selectedReviewId)?.isVerified ||
                            false
                        )}
                      >
                        {getVerifiedLabel(
                          getReviewByIdLocal(selectedReviewId)?.isVerified ||
                            false
                        )}
                      </Badge>
                    </div>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Date</p>
                    <p className='font-medium'>
                      {new Date(
                        getReviewByIdLocal(selectedReviewId)?.createdAt || ''
                      ).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </>
              )}
              <div className='flex justify-end'>
                <Button onClick={() => setShowViewModal(false)}>Fermer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {showEditModal && selectedReviewId && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Modifier l avis</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='space-y-2'>
                <label className='text-sm font-medium'>Titre</label>
                <Input
                  value={editData.title}
                  onChange={e =>
                    setEditData({ ...editData, title: e.target.value })
                  }
                />
              </div>
              <div className='space-y-2'>
                <label className='text-sm font-medium'>Commentaire</label>
                <textarea
                  value={editData.comment}
                  onChange={e =>
                    setEditData({ ...editData, comment: e.target.value })
                  }
                  className='w-full min-h-32 p-3 border rounded-lg resize-none'
                />
              </div>
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => setShowEditModal(false)}
                >
                  Annuler
                </Button>
                <Button onClick={handleUpdate}>Enregistrer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {showModerateModal && selectedReviewId && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Modérer l avis</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='space-y-2'>
                <label className='text-sm font-medium'>Visibilité</label>
                <Select
                  value={moderateData.isVisible ? 'true' : 'false'}
                  onValueChange={value =>
                    setModerateData({
                      ...moderateData,
                      isVisible: value === 'true',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='true'>Visible</SelectItem>
                    <SelectItem value='false'>Masqué</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <label className='text-sm font-medium'>Vérification</label>
                <Select
                  value={moderateData.isVerified ? 'true' : 'false'}
                  onValueChange={value =>
                    setModerateData({
                      ...moderateData,
                      isVerified: value === 'true',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='true'>Vérifié</SelectItem>
                    <SelectItem value='false'>Non vérifié</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => setShowModerateModal(false)}
                >
                  Annuler
                </Button>
                <Button onClick={handleModerate}>Appliquer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        title='Supprimer l avis'
        message={`Êtes-vous sûr de vouloir supprimer l avis de ${getReviewByIdLocal(selectedReviewId || '')?.userFirstName} ${getReviewByIdLocal(selectedReviewId || '')?.userLastName} ?`}
        confirmLabel='Supprimer'
        cancelLabel='Annuler'
        variant='danger'
        onConfirm={() => handleDelete(selectedReviewId || '')}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedReviewId(null);
        }}
      />
    </div>
  );
}
