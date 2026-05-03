'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2,
  Search,
  Filter,
  Plus,
  Globe,
  MapPin,
  Shield,
  CheckCircle,
  Package,
  Edit,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  TrendingUp,
  Calendar,
  Link as LinkIcon,
  CreditCard,
  X,
  Clock,
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardMetric,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useCompany } from '@/src/hooks/useCompany';
import { CompanyResponse, CompanyQuery } from '@/src/types/company.types';

// Helper pour formater l'erreur
const formatErrorMessage = (error: unknown): string => {
  if (!error) return 'Une erreur est survenue';
  if (typeof error === 'string') return error;
  if (typeof error === 'object') {
    // Si c'est un objet d'erreur avec message
    if ('message' in error && typeof error.message === 'string') {
      return error.message;
    }
    // Si c'est un objet avec code et message (comme dans votre API)
    if ('code' in error && 'message' in error) {
      return `${error.message} (Code: ${error.code})`;
    }
    // Sinon, essayer de le stringifier
    try {
      return JSON.stringify(error);
    } catch {
      return 'Une erreur inconnue est survenue';
    }
  }
  return String(error);
};

// Composant pour une carte entreprise
function CompanyCard({
  company,
  onView,
  onEdit,
  onDelete,
  onVerify,
  isSelected,
}: {
  company: CompanyResponse;
  onView: (company: CompanyResponse) => void;
  onEdit: (company: CompanyResponse) => void;
  onDelete: (id: string) => void;
  onVerify: (company: CompanyResponse) => void;
  isSelected: boolean;
}) {
  return (
    <div
      className={`
        group relative bg-white rounded-xl border transition-all duration-300
        hover:shadow-lg hover:-translate-y-1 cursor-pointer
        ${isSelected ? 'border-blue-500 shadow-lg ring-2 ring-blue-500/20' : 'border-gray-200'}
      `}
      onClick={() => onView(company)}
    >
      {/* En-tête avec logo et nom */}
      <div className='p-5 border-b border-gray-100'>
        <div className='flex items-start justify-between'>
          <div className='flex items-center gap-3'>
            <div className='h-12 w-12 rounded-xl bg-linear-to-br from-blue-50 to-indigo-50 flex items-center justify-center overflow-hidden'>
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt={company.companyName}
                  className='h-full w-full object-cover'
                />
              ) : (
                <Building2 className='h-6 w-6 text-blue-600' />
              )}
            </div>
            <div>
              <h3 className='font-semibold text-gray-900 group-hover:text-blue-600 transition-colors'>
                {company.companyName}
              </h3>
              <p className='text-sm text-gray-500'>@{company.companySlug}</p>
            </div>
          </div>
          <Badge variant={company.isVerified ? 'success' : 'warning'} size='sm'>
            {company.isVerified ? (
              <>
                <CheckCircle className='h-3 w-3 mr-1' />
                Vérifiée
              </>
            ) : (
              <>
                <Clock className='h-3 w-3 mr-1' />
                En attente
              </>
            )}
          </Badge>
        </div>
      </div>

      {/* Informations */}
      <div className='p-5 space-y-3'>
        {company.address && (
          <div className='flex items-start gap-2 text-sm text-gray-600'>
            <MapPin className='h-4 w-4 text-gray-400 mt-0.5 shrink-0' />
            <span>
              {company.address}
              {company.city && `, ${company.city}`}
              {company.country && `, ${company.country}`}
            </span>
          </div>
        )}

        {company.website && (
          <div className='flex items-center gap-2 text-sm'>
            <Globe className='h-4 w-4 text-gray-400' />
            <a
              href={company.website}
              target='_blank'
              rel='noopener noreferrer'
              className='text-blue-600 hover:underline truncate'
              onClick={e => e.stopPropagation()}
            >
              {company.website.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}

        {company.siret && (
          <div className='flex items-center gap-2 text-sm text-gray-600'>
            <CreditCard className='h-4 w-4 text-gray-400' />
            <span>SIRET: {company.siret}</span>
          </div>
        )}

        {/* Stats produits */}
        <div className='flex items-center gap-4 pt-2'>
          <div className='flex items-center gap-1'>
            <Package className='h-4 w-4 text-gray-400' />
            <span className='text-sm font-medium text-gray-700'>
              {company.totalProducts}
            </span>
            <span className='text-xs text-gray-500'>produits</span>
          </div>
          <div className='flex items-center gap-1'>
            <TrendingUp className='h-4 w-4 text-green-500' />
            <span className='text-sm font-medium text-gray-700'>
              {company.activeProducts}
            </span>
            <span className='text-xs text-gray-500'>actifs</span>
          </div>
        </div>
      </div>

      {/* Footer avec actions */}
      <div className='px-5 py-3 bg-gray-50 rounded-b-xl border-t border-gray-100 flex items-center justify-between'>
        <div className='flex items-center gap-1 text-xs text-gray-500'>
          <Calendar className='h-3 w-3' />
          <span>
            Créée le {new Date(company.createdAt).toLocaleDateString('fr-FR')}
          </span>
        </div>
        <div
          className='flex items-center gap-1'
          onClick={e => e.stopPropagation()}
        >
          <Button
            variant='ghost'
            size='icon-sm'
            onClick={() => onVerify(company)}
            className='text-gray-500 hover:text-blue-600'
            title={company.isVerified ? 'Retirer la vérification' : 'Vérifier'}
          >
            <Shield className='h-4 w-4' />
          </Button>
          <Button
            variant='ghost'
            size='icon-sm'
            onClick={() => onEdit(company)}
            className='text-gray-500 hover:text-blue-600'
            title='Modifier'
          >
            <Edit className='h-4 w-4' />
          </Button>
          <Button
            variant='ghost'
            size='icon-sm'
            onClick={() => onDelete(company.id)}
            className='text-gray-500 hover:text-red-600'
            title='Supprimer'
          >
            <Trash2 className='h-4 w-4' />
          </Button>
        </div>
      </div>
    </div>
  );
}

// Modal de détails entreprise
function CompanyDetailModal({
  company,
  onClose,
  onEdit,
  onVerify,
  onDelete,
}: {
  company: CompanyResponse | null;
  onClose: () => void;
  onEdit: (company: CompanyResponse) => void;
  onVerify: (company: CompanyResponse) => void;
  onDelete: (id: string) => void;
}) {
  if (!company) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center'>
      <div
        className='fixed inset-0 bg-black/30 backdrop-blur-sm'
        onClick={onClose}
      />
      <div className='relative z-10 w-full max-w-2xl mx-4 bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto'>
        {/* Header */}
        <div className='sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <div className='h-12 w-12 rounded-xl bg-linear-to-br from-blue-50 to-indigo-50 flex items-center justify-center'>
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt={company.companyName}
                  className='h-full w-full object-cover rounded-xl'
                />
              ) : (
                <Building2 className='h-6 w-6 text-blue-600' />
              )}
            </div>
            <div>
              <h2 className='text-xl font-bold text-gray-900'>
                {company.companyName}
              </h2>
              <p className='text-sm text-gray-500'>@{company.companySlug}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-2 rounded-lg hover:bg-gray-100 transition-colors'
          >
            <X className='h-5 w-5 text-gray-500' />
          </button>
        </div>

        {/* Content */}
        <div className='p-6 space-y-6'>
          {/* Status Banner */}
          <div
            className={`
            p-4 rounded-xl flex items-center gap-3
            ${company.isVerified ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}
          `}
          >
            {company.isVerified ? (
              <CheckCircle className='h-6 w-6 text-green-600' />
            ) : (
              <AlertCircle className='h-6 w-6 text-yellow-600' />
            )}
            <div className='flex-1'>
              <p
                className={`font-medium ${company.isVerified ? 'text-green-800' : 'text-yellow-800'}`}
              >
                {company.isVerified
                  ? 'Entreprise vérifiée'
                  : 'Entreprise en attente de vérification'}
              </p>
              <p
                className={`text-sm ${company.isVerified ? 'text-green-600' : 'text-yellow-600'}`}
              >
                {company.isVerified
                  ? `Vérifiée le ${new Date(company.verifiedAt!).toLocaleDateString('fr-FR')}`
                  : "La vérification permet d'augmenter la crédibilité de l'entreprise"}
              </p>
            </div>
            <Button
              variant={company.isVerified ? 'outline' : 'default'}
              size='sm'
              onClick={() => onVerify(company)}
            >
              <Shield className='h-4 w-4 mr-2' />
              {company.isVerified ? 'Retirer la vérification' : 'Vérifier'}
            </Button>
          </div>

          {/* Informations générales */}
          <Card variant='outline'>
            <CardHeader>
              <CardTitle className='text-lg'>Informations générales</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    ID Utilisateur
                  </label>
                  <p className='text-sm text-gray-900 font-mono mt-1'>
                    {company.userId}
                  </p>
                </div>
                <div>
                  <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    ID Entreprise
                  </label>
                  <p className='text-sm text-gray-900 font-mono mt-1'>
                    {company.id}
                  </p>
                </div>
              </div>

              {company.description && (
                <div>
                  <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Description
                  </label>
                  <p className='text-sm text-gray-700 mt-1'>
                    {company.description}
                  </p>
                </div>
              )}

              <div className='grid grid-cols-2 gap-4'>
                {company.address && (
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Adresse
                    </label>
                    <p className='text-sm text-gray-900 mt-1'>
                      {company.address}
                      {company.city && <>, {company.city}</>}
                    </p>
                  </div>
                )}
                {company.country && (
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Pays
                    </label>
                    <p className='text-sm text-gray-900 mt-1'>
                      {company.country}
                    </p>
                  </div>
                )}
              </div>

              <div className='grid grid-cols-2 gap-4'>
                {company.website && (
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Site web
                    </label>
                    <a
                      href={company.website}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='text-sm text-blue-600 hover:underline flex items-center gap-1 mt-1'
                    >
                      {company.website}
                      <LinkIcon className='h-3 w-3' />
                    </a>
                  </div>
                )}
                {company.siret && (
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      SIRET
                    </label>
                    <p className='text-sm text-gray-900 font-mono mt-1'>
                      {company.siret}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Statistiques produits */}
          <Card variant='outline'>
            <CardHeader>
              <CardTitle className='text-lg'>Statistiques produits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className='grid grid-cols-2 gap-4'>
                <div className='text-center p-4 bg-gray-50 rounded-xl'>
                  <Package className='h-6 w-6 text-blue-600 mx-auto mb-2' />
                  <p className='text-2xl font-bold text-gray-900'>
                    {company.totalProducts}
                  </p>
                  <p className='text-xs text-gray-500'>Total produits</p>
                </div>
                <div className='text-center p-4 bg-gray-50 rounded-xl'>
                  <TrendingUp className='h-6 w-6 text-green-600 mx-auto mb-2' />
                  <p className='text-2xl font-bold text-gray-900'>
                    {company.activeProducts}
                  </p>
                  <p className='text-xs text-gray-500'>Produits actifs</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dates */}
          <Card variant='outline'>
            <CardHeader>
              <CardTitle className='text-lg'>Dates</CardTitle>
            </CardHeader>
            <CardContent className='space-y-3'>
              <div className='flex justify-between'>
                <span className='text-sm text-gray-500'>Créée le</span>
                <span className='text-sm font-medium text-gray-900'>
                  {new Date(company.createdAt).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-sm text-gray-500'>
                  Dernière mise à jour
                </span>
                <span className='text-sm font-medium text-gray-900'>
                  {new Date(company.updatedAt).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Actions */}
        <div className='sticky bottom-0 bg-gray-50 border-t border-gray-100 px-6 py-4 flex items-center justify-end gap-3'>
          <Button variant='outline' onClick={onClose}>
            Fermer
          </Button>
          <Button variant='outline' onClick={() => onEdit(company)}>
            <Edit className='h-4 w-4 mr-2' />
            Modifier
          </Button>
          <Button
            variant='destructive'
            onClick={() => {
              onDelete(company.id);
              onClose();
            }}
          >
            <Trash2 className='h-4 w-4 mr-2' />
            Supprimer
          </Button>
        </div>
      </div>
    </div>
  );
}

// Modal d'édition
function EditCompanyModal({
  company,
  onClose,
  onSave,
}: {
  company: CompanyResponse;
  onClose: () => void;
  onSave: (id: string, data: Partial<CompanyResponse>) => Promise<void>;
}) {
  const [formData, setFormData] = useState({
    companyName: company.companyName,
    description: company.description || '',
    address: company.address || '',
    city: company.city || '',
    country: company.country,
    website: company.website || '',
    siret: company.siret || '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await onSave(company.id, formData);
    setIsSaving(false);
    onClose();
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center'>
      <div
        className='fixed inset-0 bg-black/30 backdrop-blur-sm'
        onClick={onClose}
      />
      <div className='relative z-10 w-full max-w-lg mx-4 bg-white rounded-2xl shadow-2xl'>
        <div className='px-6 py-4 border-b border-gray-100 flex items-center justify-between'>
          <h2 className='text-xl font-bold text-gray-900'>
            Modifier l'entreprise
          </h2>
          <button
            onClick={onClose}
            className='p-2 rounded-lg hover:bg-gray-100 transition-colors'
          >
            <X className='h-5 w-5 text-gray-500' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='p-6 space-y-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Nom de l'entreprise *
            </label>
            <Input
              value={formData.companyName}
              onChange={e =>
                setFormData({ ...formData, companyName: e.target.value })
              }
              required
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Description
            </label>
            <textarea
              className='w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors min-h-25'
              value={formData.description}
              onChange={e =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Adresse
            </label>
            <Input
              value={formData.address}
              onChange={e =>
                setFormData({ ...formData, address: e.target.value })
              }
            />
          </div>

          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Ville
              </label>
              <Input
                value={formData.city}
                onChange={e =>
                  setFormData({ ...formData, city: e.target.value })
                }
              />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Pays
              </label>
              <Input
                value={formData.country}
                onChange={e =>
                  setFormData({ ...formData, country: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Site web
            </label>
            <Input
              type='url'
              value={formData.website}
              onChange={e =>
                setFormData({ ...formData, website: e.target.value })
              }
              placeholder='https://...'
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              SIRET
            </label>
            <Input
              value={formData.siret}
              onChange={e =>
                setFormData({ ...formData, siret: e.target.value })
              }
            />
          </div>

          <div className='flex items-center justify-end gap-3 pt-4'>
            <Button type='button' variant='outline' onClick={onClose}>
              Annuler
            </Button>
            <Button type='submit' loading={isSaving}>
              Enregistrer
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CompaniesPage() {
  const {
    companies,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    error,
    isAdmin,
    fetchAllCompanies,
    updateCompany,
    updateCompanyStatus,
    deleteCompany,
    clearError,
  } = useCompany();

  // États locaux
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterCity, setFilterCity] = useState<string>('all');
  const [filterVerified, setFilterVerified] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCompany, setSelectedCompany] =
    useState<CompanyResponse | null>(null);
  const [editingCompany, setEditingCompany] = useState<CompanyResponse | null>(
    null
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState<string | null>(null);
  const [showVerifyConfirm, setShowVerifyConfirm] = useState(false);
  const [companyToVerify, setCompanyToVerify] =
    useState<CompanyResponse | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Formater l'erreur pour l'affichage
  const errorMessage = useMemo(() => formatErrorMessage(error), [error]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch companies avec filtres
  const fetchFilteredCompanies = useCallback(() => {
    if (!isAdmin) return;

    const query: CompanyQuery = {
      page: currentPage,
      limit: 10,
    };

    if (debouncedSearch) {
      query.search = debouncedSearch;
    }
    if (filterCity !== 'all') {
      query.city = filterCity;
    }
    if (filterVerified !== 'all') {
      query.isVerified = filterVerified === 'verified';
    }

    fetchAllCompanies(query);
  }, [isAdmin, currentPage, debouncedSearch, filterCity, filterVerified]);

  useEffect(() => {
    fetchFilteredCompanies();
  }, [fetchFilteredCompanies]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filterCity, filterVerified]);

  // Get unique cities for filter
  const cities = useMemo(() => {
    return Array.from(
      new Set(companies.map(c => c.city).filter(Boolean))
    ) as string[];
  }, [companies]);

  // Stats calculées
  const stats = useMemo(() => {
    const totalCompanies = companies.length;
    const verifiedCompanies = companies.filter(c => c.isVerified).length;
    const unverifiedCompanies = totalCompanies - verifiedCompanies;
    const totalProducts = companies.reduce(
      (sum, c) => sum + c.totalProducts,
      0
    );
    const activeProducts = companies.reduce(
      (sum, c) => sum + c.activeProducts,
      0
    );
    const verificationRate =
      totalCompanies > 0 ? (verifiedCompanies / totalCompanies) * 100 : 0;

    return {
      totalCompanies,
      verifiedCompanies,
      unverifiedCompanies,
      totalProducts,
      activeProducts,
      verificationRate,
    };
  }, [companies]);

  // Handlers
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleRefresh = () => {
    clearError();
    fetchFilteredCompanies();
  };

  const handleViewCompany = (company: CompanyResponse) => {
    setSelectedCompany(company);
    setShowDetailModal(true);
  };

  const handleEditCompany = (company: CompanyResponse) => {
    setEditingCompany(company);
    setShowEditModal(true);
  };

  const handleSaveEdit = async (id: string, data: Partial<CompanyResponse>) => {
    const result = await updateCompany(id, data);
    if (result.data) {
      handleRefresh();
    }
  };

  const handleDeleteClick = (companyId: string) => {
    setCompanyToDelete(companyId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (companyToDelete && isAdmin) {
      const result = await deleteCompany(companyToDelete);
      if (!result.error) {
        if (selectedCompany?.id === companyToDelete) {
          setShowDetailModal(false);
          setSelectedCompany(null);
        }
        handleRefresh();
      }
    }
    setShowDeleteConfirm(false);
    setCompanyToDelete(null);
  };

  const handleVerifyClick = (company: CompanyResponse) => {
    setCompanyToVerify(company);
    setShowVerifyConfirm(true);
  };

  const handleConfirmVerify = async () => {
    if (companyToVerify && isAdmin) {
      const result = await updateCompanyStatus(companyToVerify.id, {
        isVerified: !companyToVerify.isVerified,
      });
      if (!result.error) {
        handleRefresh();
        if (selectedCompany?.id === companyToVerify.id && result.data) {
          setSelectedCompany(result.data);
        }
      }
    }
    setShowVerifyConfirm(false);
    setCompanyToVerify(null);
  };

  // Loader
  if (isLoading && companies.length === 0) {
    return <AdministratorsLoader />;
  }

  // Accès refusé
  if (!isAdmin) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <Alert variant='destructive' className='max-w-md'>
          <AlertCircle className='h-4 w-4' />
          <AlertTitle>Accès refusé</AlertTitle>
          <AlertDescription>
            Vous n'avez pas les droits d'administration pour accéder à cette
            page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className='min-h-screen'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex items-center justify-between'>
            <div>
              <h1 className='text-3xl font-bold bg-linear-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent'>
                Gestion des entreprises
              </h1>
              <p className='text-gray-500 mt-1'>
                Gérez toutes les entreprises inscrites sur la plateforme
              </p>
            </div>
            <div className='flex items-center gap-3'>
              <Button
                variant='outline'
                onClick={handleRefresh}
                loading={isLoading}
              >
                <RefreshCw className='h-4 w-4 mr-2' />
                Actualiser
              </Button>
              <Button>
                <Plus className='h-4 w-4 mr-2' />
                Nouvelle entreprise
              </Button>
            </div>
          </div>
        </div>

        {/* Error Alert - Correction ici */}
        {error && (
          <Alert variant='destructive' className='mb-6'>
            <AlertCircle className='h-4 w-4' />
            <AlertTitle>Erreur</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8'>
          <CardMetric
            title='Total entreprises'
            value={stats.totalCompanies}
            icon={<Building2 className='h-5 w-5' />}
            gradient
          />
          <CardMetric
            title='Entreprises vérifiées'
            value={stats.verifiedCompanies}
            icon={<CheckCircle className='h-5 w-5' />}
            trend={{
              value: Math.round(stats.verificationRate),
              label: 'taux de vérification',
              positive: true,
            }}
          />
          <CardMetric
            title='Total produits'
            value={stats.totalProducts}
            icon={<Package className='h-5 w-5' />}
          />
          <CardMetric
            title='Produits actifs'
            value={stats.activeProducts}
            icon={<TrendingUp className='h-5 w-5' />}
          />
        </div>

        {/* Filters */}
        <Card className='mb-8'>
          <CardContent className='p-6'>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>

              <Select value={filterCity} onValueChange={setFilterCity}>
                <SelectTrigger leftIcon={<MapPin className='h-4 w-4' />}>
                  <SelectValue placeholder='Toutes les villes' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Toutes les villes</SelectItem>
                  {cities.map(city => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterVerified} onValueChange={setFilterVerified}>
                <SelectTrigger leftIcon={<Shield className='h-4 w-4' />}>
                  <SelectValue placeholder='Tous les statuts' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous les statuts</SelectItem>
                  <SelectItem value='verified'>Vérifiées</SelectItem>
                  <SelectItem value='unverified'>Non vérifiées</SelectItem>
                </SelectContent>
              </Select>

              <div className='flex items-center gap-2'>
                <div className='flex-1 text-sm text-gray-500'>
                  {total} entreprise{total !== 1 ? 's' : ''}
                </div>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => {
                    setSearchTerm('');
                    setFilterCity('all');
                    setFilterVerified('all');
                  }}
                >
                  <Filter className='h-4 w-4 mr-2' />
                  Réinitialiser
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Companies Grid */}
        {companies.length === 0 ? (
          <Card className='text-center py-12'>
            <CardContent>
              <Building2 className='h-12 w-12 text-gray-300 mx-auto mb-4' />
              <CardTitle className='text-xl text-gray-500 mb-2'>
                Aucune entreprise trouvée
              </CardTitle>
              <CardDescription>
                Aucune entreprise ne correspond à vos critères de recherche.
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8'>
            {companies.map(company => (
              <CompanyCard
                key={company.id}
                company={company}
                onView={handleViewCompany}
                onEdit={handleEditCompany}
                onDelete={handleDeleteClick}
                onVerify={handleVerifyClick}
                isSelected={selectedCompany?.id === company.id}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className='flex items-center justify-between border-t border-gray-200 pt-6'>
            <div className='text-sm text-gray-500'>
              Page {page} sur {totalPages} - {total} entreprise
              {total !== 1 ? 's' : ''}
            </div>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
              >
                <ChevronLeft className='h-4 w-4 mr-1' />
                Précédent
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <Button
                    key={pageNum}
                    variant={pageNum === page ? 'default' : 'outline'}
                    size='sm'
                    onClick={() => handlePageChange(pageNum)}
                    className='w-9'
                  >
                    {pageNum}
                  </Button>
                );
              })}
              <Button
                variant='outline'
                size='sm'
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
              >
                Suivant
                <ChevronRight className='h-4 w-4 ml-1' />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showDetailModal && selectedCompany && (
        <CompanyDetailModal
          company={selectedCompany}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedCompany(null);
          }}
          onEdit={handleEditCompany}
          onVerify={handleVerifyClick}
          onDelete={handleDeleteClick}
        />
      )}

      {showEditModal && editingCompany && (
        <EditCompanyModal
          company={editingCompany}
          onClose={() => {
            setShowEditModal(false);
            setEditingCompany(null);
          }}
          onSave={handleSaveEdit}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Supprimer l'entreprise"
        message='Êtes-vous sûr de vouloir supprimer cette entreprise ? Cette action est irréversible et supprimera également tous les produits associés.'
        confirmLabel='Supprimer'
        cancelLabel='Annuler'
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setCompanyToDelete(null);
        }}
        variant='danger'
      />

      <ConfirmModal
        isOpen={showVerifyConfirm}
        title={
          companyToVerify?.isVerified
            ? 'Retirer la vérification'
            : "Vérifier l'entreprise"
        }
        message={
          companyToVerify?.isVerified
            ? 'Êtes-vous sûr de vouloir retirer la vérification de cette entreprise ?'
            : 'Êtes-vous sûr de vouloir vérifier cette entreprise ? Cela augmentera sa crédibilité sur la plateforme.'
        }
        confirmLabel={companyToVerify?.isVerified ? 'Retirer' : 'Vérifier'}
        cancelLabel='Annuler'
        onConfirm={handleConfirmVerify}
        onCancel={() => {
          setShowVerifyConfirm(false);
          setCompanyToVerify(null);
        }}
        variant={companyToVerify?.isVerified ? 'warning' : 'info'}
      />
    </div>
  );
}
