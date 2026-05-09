'use client';

import { useState, useEffect, useCallback } from 'react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useReview } from '@/hooks/useReview';
import { useAuth } from '@/hooks/useAuth';
import type { Review, ReviewQueryParams } from '@/types/review';

// Composant Loader simple
function ReviewsLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
    </div>
  );
}

// Modal de confirmation
function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!isOpen) return null;

  const variantClasses = {
    danger: 'bg-red-600 hover:bg-red-700',
    warning: 'bg-amber-600 hover:bg-amber-700',
    info: 'bg-indigo-600 hover:bg-indigo-700',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="mt-2 text-sm text-gray-600">{message}</p>
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${variantClasses[variant]} transition-colors`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminReviewsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const {
    reviews,
    total,
    page,
    limit,
    isLoading: reviewsLoading,
    error,
    fetchReviews,
    fetchReviewById,
    updateReview,
    deleteReview,
    moderateReview,
    clearError,
  } = useReview();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRating, setFilterRating] = useState<string>('all');
  const [filterVisibility, setFilterVisibility] = useState<string>('all');
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showModerateModal, setShowModerateModal] = useState(false);
  const [editData, setEditData] = useState({ title: '', comment: '' });
  const [moderateData, setModerateData] = useState({ isVisible: true, isVerified: false });
  const [currentPage, setCurrentPage] = useState(1);
  const LIMIT = 20;

  // Charger les avis
  const loadReviews = useCallback(() => {
    const params: ReviewQueryParams = {
      page: currentPage,
      limit: LIMIT,
    };
    fetchReviews(params);
  }, [currentPage, fetchReviews]);

  useEffect(() => {
    if (isAdmin) {
      loadReviews();
    }
  }, [isAdmin, loadReviews]);

  // Statistiques
  const getAverageRating = () => {
    if (!reviews || reviews.length === 0) return '0';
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

  const ratingDistribution = getRatingDistribution();
  const hiddenReviewsCount = reviews?.filter(r => !r.isVisible).length || 0;
  const totalPages = Math.ceil(total / LIMIT);

  const getRatingStars = (rating: number) => {
    return Array(5).fill(0).map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  const filteredReviews = reviews?.filter(review => {
    const matchesSearch = 
      (review.title?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (review.comment?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (review.userFirstName?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (review.userLastName?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
    const matchesRating = filterRating === 'all' || review.rating === parseInt(filterRating);
    const matchesVisibility = 
      filterVisibility === 'all' ||
      (filterVisibility === 'visible' && review.isVisible) ||
      (filterVisibility === 'hidden' && !review.isVisible);
    return matchesSearch && matchesRating && matchesVisibility;
  }) || [];

  const handleRefresh = () => {
    clearError();
    loadReviews();
  };

  const handleModerate = async () => {
    if (!selectedReview) return;
    await moderateReview(selectedReview.id, moderateData);
    setShowModerateModal(false);
    setSelectedReview(null);
    setModerateData({ isVisible: true, isVerified: false });
    loadReviews();
  };

  const handleDelete = async () => {
    if (!selectedReview) return;
    await deleteReview(selectedReview.id);
    setShowDeleteModal(false);
    setSelectedReview(null);
    loadReviews();
  };

  const handleUpdate = async () => {
    if (!selectedReview) return;
    await updateReview(selectedReview.id, editData);
    setShowEditModal(false);
    setSelectedReview(null);
    setEditData({ title: '', comment: '' });
    loadReviews();
  };

  const handleView = async (reviewId: string) => {
    const review = await fetchReviewById(reviewId);
    if (review) {
      setSelectedReview(review);
      setShowViewModal(true);
    }
  };

  const openModerateModal = (review: Review) => {
    setSelectedReview(review);
    setModerateData({ isVisible: review.isVisible, isVerified: review.isVerified });
    setShowModerateModal(true);
  };

  const openEditModal = (review: Review) => {
    setSelectedReview(review);
    setEditData({ title: review.title || '', comment: review.comment || '' });
    setShowEditModal(true);
  };

  const openDeleteModal = (review: Review) => {
    setSelectedReview(review);
    setShowDeleteModal(true);
  };

  const isLoading = authLoading || (reviewsLoading && reviews?.length === 0);

  if (isLoading) {
    return <ReviewsLoader />;
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="bg-red-100 p-4 rounded-full">
          <Shield className="h-16 w-16 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Accès Réservé</h2>
        <p className="text-gray-600 text-center max-w-md">
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          administrateurs peuvent gérer les avis.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Avis Clients</h1>
          <p className='text-gray-600'>Gérez et modérez les avis clients</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <StatCard title="Total Avis" value={total || 0} icon={Star} color="indigo" />
        <StatCard title="Note Moyenne" value={`${getAverageRating()}/5`} icon={TrendingUp} color="yellow" />
        <StatCard title="5 Étoiles" value={ratingDistribution[5]} icon={CheckCircle} color="green" />
        <StatCard title="À Modérer" value={hiddenReviewsCount} icon={AlertTriangle} color="orange" />
      </div>

      {/* Reviews List */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between flex-wrap gap-4'>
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
                  <SelectValue placeholder="Notes" />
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
              <Select value={filterVisibility} onValueChange={setFilterVisibility}>
                <SelectTrigger className='w-40'>
                  <Eye className='h-4 w-4 mr-2' />
                  <SelectValue placeholder="Visibilité" />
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
                  <div className='flex items-start justify-between flex-wrap gap-4'>
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-center space-x-3 mb-2 flex-wrap gap-2'>
                        <div className='flex space-x-1'>{getRatingStars(review.rating)}</div>
                        <span className='font-medium text-gray-900'>{review.title || 'Sans titre'}</span>
                        <span className='text-sm text-gray-500'>
                          {review.userFirstName} {review.userLastName}
                        </span>
                        <Badge variant={review.isVisible ? 'default' : 'secondary'} size='sm'>
                          {review.isVisible ? 'Visible' : 'Masqué'}
                        </Badge>
                        <Badge variant={review.isVerified ? 'default' : 'secondary'} size='sm'>
                          {review.isVerified ? 'Vérifié' : 'Non vérifié'}
                        </Badge>
                      </div>
                      <p className='text-sm text-gray-600 mb-2 line-clamp-2'>{review.comment}</p>
                      <div className='flex items-center space-x-4 text-sm text-gray-500'>
                        <span className='flex items-center'>
                          <Clock className='h-3 w-3 mr-1' />
                          {new Date(review.createdAt).toLocaleDateString('fr-FR')}
                        </span>
                        <span className='flex items-center'>
                          <ThumbsUp className='h-3 w-3 mr-1' />
                          {review.likeCount} likes
                        </span>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Button variant='outline' size='sm' onClick={() => handleView(review.id)}>
                        <Eye className='h-4 w-4' />
                      </Button>
                      <Button variant='outline' size='sm' onClick={() => openEditModal(review)}>
                        <Edit className='h-4 w-4' />
                      </Button>
                      <Button variant='outline' size='sm' onClick={() => openModerateModal(review)}>
                        <Shield className='h-4 w-4' />
                      </Button>
                      <Button variant='destructive' size='sm' onClick={() => openDeleteModal(review)}>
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className='flex items-center justify-between pt-4'>
          <p className='text-sm text-gray-600'>Page {currentPage} sur {totalPages}</p>
          <div className='flex items-center space-x-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Précédent
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedReview && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'>
          <Card className='w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto'>
            <CardHeader>
              <CardTitle>Détails de l'avis</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div>
                <p className='text-sm text-gray-500'>Client</p>
                <p className='font-medium'>{selectedReview.userFirstName} {selectedReview.userLastName}</p>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Note</p>
                <div className='flex space-x-1'>{getRatingStars(selectedReview.rating)}</div>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Titre</p>
                <p className='font-medium'>{selectedReview.title || 'Sans titre'}</p>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Commentaire</p>
                <p className='font-medium'>{selectedReview.comment}</p>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Statut</p>
                <div className='flex space-x-2'>
                  <Badge variant={selectedReview.isVisible ? 'default' : 'secondary'}>
                    {selectedReview.isVisible ? 'Visible' : 'Masqué'}
                  </Badge>
                  <Badge variant={selectedReview.isVerified ? 'default' : 'secondary'}>
                    {selectedReview.isVerified ? 'Vérifié' : 'Non vérifié'}
                  </Badge>
                </div>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Date</p>
                <p className='font-medium'>{new Date(selectedReview.createdAt).toLocaleDateString('fr-FR')}</p>
              </div>
              <div className='flex justify-end'>
                <Button onClick={() => setShowViewModal(false)}>Fermer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedReview && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Modifier l'avis</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div>
                <label className='text-sm font-medium'>Titre</label>
                <Input
                  value={editData.title}
                  onChange={e => setEditData({ ...editData, title: e.target.value })}
                />
              </div>
              <div>
                <label className='text-sm font-medium'>Commentaire</label>
                <textarea
                  value={editData.comment}
                  onChange={e => setEditData({ ...editData, comment: e.target.value })}
                  className='w-full min-h-32 p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500'
                />
              </div>
              <div className='flex justify-end space-x-2'>
                <Button variant='outline' onClick={() => setShowEditModal(false)}>Annuler</Button>
                <Button onClick={handleUpdate}>Enregistrer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Moderate Modal */}
      {showModerateModal && selectedReview && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Modérer l'avis</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div>
                <label className='text-sm font-medium'>Visibilité</label>
                <Select
                  value={moderateData.isVisible ? 'true' : 'false'}
                  onValueChange={value => setModerateData({ ...moderateData, isVisible: value === 'true' })}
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
              <div>
                <label className='text-sm font-medium'>Vérification</label>
                <Select
                  value={moderateData.isVerified ? 'true' : 'false'}
                  onValueChange={value => setModerateData({ ...moderateData, isVerified: value === 'true' })}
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
                <Button variant='outline' onClick={() => setShowModerateModal(false)}>Annuler</Button>
                <Button onClick={handleModerate}>Appliquer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Supprimer l'avis"
        message={`Êtes-vous sûr de vouloir supprimer l'avis de ${selectedReview?.userFirstName} ${selectedReview?.userLastName} ?`}
        confirmLabel='Supprimer'
        cancelLabel='Annuler'
        variant='danger'
        onConfirm={handleDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedReview(null);
        }}
      />
    </div>
  );
}

// Composant StatCard interne
function StatCard({ title, value, icon: Icon, color }: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: 'text-indigo-600 bg-indigo-100',
    yellow: 'text-yellow-600 bg-yellow-100',
    green: 'text-green-600 bg-green-100',
    orange: 'text-orange-600 bg-orange-100',
  };

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium text-gray-600'>{title}</CardTitle>
        <div className={`rounded-lg ${colorClasses[color]} p-2`}>
          <Icon className={`h-4 w-4 text-${color}-600`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold text-gray-900'>{value}</div>
      </CardContent>
    </Card>
  );
}
