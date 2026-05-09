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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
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
import { useCompany } from '@/hooks/useCompany';
import { useAuth } from '@/hooks/useAuth';
import type { Company, CompanyQueryParams } from '@/types/company';

// Loader simple
function CompaniesLoader() {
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
    info: 'bg-blue-600 hover:bg-blue-700',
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

// Composant StatCard interne
function StatCard({ title, value, trend, icon: Icon }: { title: string; value: number; trend?: string; icon: React.ElementType }) {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium text-gray-600'>{title}</CardTitle>
        <div className='rounded-lg bg-indigo-100 p-2'><Icon className='h-4 w-4 text-indigo-600' /></div>
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold text-gray-900'>{value.toLocaleString()}</div>
        {trend && <p className='text-xs text-green-600 mt-1'>Taux: {trend}</p>}
      </CardContent>
    </Card>
  );
}

// Composant pour une carte entreprise
function CompanyCard({
  company,
  onView,
  onEdit,
  onDelete,
  onVerify,
  isSelected,
}: {
  company: Company;
  onView: (company: Company) => void;
  onEdit: (company: Company) => void;
  onDelete: (id: string) => void;
  onVerify: (company: Company) => void;
  isSelected: boolean;
}) {
  return (
    <div
      className={`
        group relative bg-white rounded-xl border transition-all duration-300
        hover:shadow-lg hover:-translate-y-1 cursor-pointer
        ${isSelected ? 'border-indigo-500 shadow-lg ring-2 ring-indigo-500/20' : 'border-gray-200'}
      `}
      onClick={() => onView(company)}
    >
      <div className='p-5 border-b border-gray-100'>
        <div className='flex items-start justify-between'>
          <div className='flex items-center gap-3'>
            <div className='h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center overflow-hidden'>
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt={company.companyName}
                  className='h-full w-full object-cover'
                />
              ) : (
                <Building2 className='h-6 w-6 text-indigo-600' />
              )}
            </div>
            <div>
              <h3 className='font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors'>
                {company.companyName}
              </h3>
              <p className='text-sm text-gray-500'>@{company.companySlug}</p>
            </div>
          </div>
          <Badge variant={company.isVerified ? 'default' : 'secondary'} size='sm'>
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
              className='text-indigo-600 hover:underline truncate'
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

      <div className='px-5 py-3 bg-gray-50 rounded-b-xl border-t border-gray-100 flex items-center justify-between'>
        <div className='flex items-center gap-1 text-xs text-gray-500'>
          <Calendar className='h-3 w-3' />
          <span>
            Créée le {new Date(company.createdAt).toLocaleDateString('fr-FR')}
          </span>
        </div>
        <div className='flex items-center gap-1' onClick={e => e.stopPropagation()}>
          <button
            onClick={() => onVerify(company)}
            className='p-2 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors'
            title={company.isVerified ? 'Retirer la vérification' : 'Vérifier'}
          >
            <Shield className='h-4 w-4' />
          </button>
          <button
            onClick={() => onEdit(company)}
            className='p-2 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors'
            title='Modifier'
          >
            <Edit className='h-4 w-4' />
          </button>
          <button
            onClick={() => onDelete(company.id)}
            className='p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors'
            title='Supprimer'
          >
            <Trash2 className='h-4 w-4' />
          </button>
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
  company: Company | null;
  onClose: () => void;
  onEdit: (company: Company) => void;
  onVerify: (company: Company) => void;
  onDelete: (id: string) => void;
}) {
  if (!company) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center'>
      <div className='fixed inset-0 bg-black/30 backdrop-blur-sm' onClick={onClose} />
      <div className='relative z-10 w-full max-w-2xl mx-4 bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto'>
        <div className='sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <div className='h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center'>
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.companyName} className='h-full w-full object-cover rounded-xl' />
              ) : (
                <Building2 className='h-6 w-6 text-indigo-600' />
              )}
            </div>
            <div>
              <h2 className='text-xl font-bold text-gray-900'>{company.companyName}</h2>
              <p className='text-sm text-gray-500'>@{company.companySlug}</p>
            </div>
          </div>
          <button onClick={onClose} className='p-2 rounded-lg hover:bg-gray-100 transition-colors'>
            <X className='h-5 w-5 text-gray-500' />
          </button>
        </div>

        <div className='p-6 space-y-6'>
          <div className={`p-4 rounded-xl flex items-center gap-3 ${
            company.isVerified ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
          }`}>
            {company.isVerified ? (
              <CheckCircle className='h-6 w-6 text-green-600' />
            ) : (
              <AlertCircle className='h-6 w-6 text-yellow-600' />
            )}
            <div className='flex-1'>
              <p className={`font-medium ${company.isVerified ? 'text-green-800' : 'text-yellow-800'}`}>
                {company.isVerified ? 'Entreprise vérifiée' : 'Entreprise en attente de vérification'}
              </p>
              <p className={`text-sm ${company.isVerified ? 'text-green-600' : 'text-yellow-600'}`}>
                {company.isVerified
                  ? `Vérifiée le ${company.verifiedAt ? new Date(company.verifiedAt).toLocaleDateString('fr-FR') : '-'}`
                  : "La vérification permet d'augmenter la crédibilité de l'entreprise"}
              </p>
            </div>
            <button
              onClick={() => onVerify(company)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                company.isVerified
                  ? 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              <Shield className='h-4 w-4 inline mr-2' />
              {company.isVerified ? 'Retirer la vérification' : 'Vérifier'}
            </button>
          </div>

          <div className='bg-gray-50 rounded-xl p-4 space-y-3'>
            <h3 className='font-medium text-gray-900'>Informations générales</h3>
            <div className='grid grid-cols-2 gap-4 text-sm'>
              <div>
                <span className='text-gray-500'>ID Utilisateur</span>
                <p className='font-mono text-gray-900'>{company.userId}</p>
              </div>
              <div>
                <span className='text-gray-500'>ID Entreprise</span>
                <p className='font-mono text-gray-900'>{company.id}</p>
              </div>
            </div>
            {company.description && (
              <div>
                <span className='text-gray-500'>Description</span>
                <p className='text-gray-700 mt-1'>{company.description}</p>
              </div>
            )}
            <div className='grid grid-cols-2 gap-4'>
              {company.address && (
                <div>
                  <span className='text-gray-500'>Adresse</span>
                  <p className='text-gray-900'>{company.address}{company.city && `, ${company.city}`}</p>
                </div>
              )}
              {company.country && (
                <div>
                  <span className='text-gray-500'>Pays</span>
                  <p className='text-gray-900'>{company.country}</p>
                </div>
              )}
            </div>
            <div className='grid grid-cols-2 gap-4'>
              {company.website && (
                <div>
                  <span className='text-gray-500'>Site web</span>
                  <a href={company.website} target='_blank' rel='noopener noreferrer' className='text-indigo-600 hover:underline flex items-center gap-1'>
                    {company.website}
                    <LinkIcon className='h-3 w-3' />
                  </a>
                </div>
              )}
              {company.siret && (
                <div>
                  <span className='text-gray-500'>SIRET</span>
                  <p className='font-mono text-gray-900'>{company.siret}</p>
                </div>
              )}
            </div>
          </div>

          <div className='bg-gray-50 rounded-xl p-4'>
            <h3 className='font-medium text-gray-900 mb-3'>Statistiques produits</h3>
            <div className='grid grid-cols-2 gap-4 text-center'>
              <div className='bg-white rounded-lg p-3'>
                <Package className='h-5 w-5 text-indigo-600 mx-auto mb-1' />
                <p className='text-2xl font-bold text-gray-900'>{company.totalProducts}</p>
                <p className='text-xs text-gray-500'>Total produits</p>
              </div>
              <div className='bg-white rounded-lg p-3'>
                <TrendingUp className='h-5 w-5 text-green-600 mx-auto mb-1' />
                <p className='text-2xl font-bold text-gray-900'>{company.activeProducts}</p>
                <p className='text-xs text-gray-500'>Produits actifs</p>
              </div>
            </div>
          </div>

          <div className='bg-gray-50 rounded-xl p-4'>
            <h3 className='font-medium text-gray-900 mb-3'>Dates</h3>
            <div className='space-y-2 text-sm'>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Créée le</span>
                <span className='font-medium'>{new Date(company.createdAt).toLocaleDateString('fr-FR')}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Dernière mise à jour</span>
                <span className='font-medium'>{new Date(company.updatedAt).toLocaleDateString('fr-FR')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className='sticky bottom-0 bg-gray-50 border-t border-gray-100 px-6 py-4 flex items-center justify-end gap-3'>
          <button onClick={onClose} className='px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900'>Fermer</button>
          <button onClick={() => onEdit(company)} className='px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors'>
            <Edit className='h-4 w-4 inline mr-2' />
            Modifier
          </button>
          <button onClick={() => onDelete(company.id)} className='px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors'>
            <Trash2 className='h-4 w-4 inline mr-2' />
            Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CompaniesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  // Extraction des méthodes admin uniquement
  const {
    companies,
    total,
    page,
    limit,
    isLoading: companiesLoading,
    error,
    fetchAllCompanies,      // Admin: Récupérer toutes les entreprises
    updateCompanyStatus,    // Admin: Modifier le statut (vérification)
    deleteCompany,          // Admin: Supprimer une entreprise
    clearError,
  } = useCompany();

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterCity, setFilterCity] = useState<string>('all');
  const [filterVerified, setFilterVerified] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState<string | null>(null);
  const [showVerifyConfirm, setShowVerifyConfirm] = useState(false);
  const [companyToVerify, setCompanyToVerify] = useState<Company | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Réinitialiser la page quand les filtres changent
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filterCity, filterVerified]);

  // Fetch des entreprises avec les filtres
  const fetchFilteredCompanies = useCallback(() => {
    if (!isAdmin) return;
    
    const query: CompanyQueryParams = {
      page: currentPage,
      limit: 10,
    };
    
    if (debouncedSearch) query.search = debouncedSearch;
    if (filterCity !== 'all') query.city = filterCity;
    if (filterVerified !== 'all') query.isVerified = filterVerified === 'verified';
    
    fetchAllCompanies(query);
  }, [isAdmin, currentPage, debouncedSearch, filterCity, filterVerified, fetchAllCompanies]);

  // Exécuter la recherche quand les paramètres changent
  useEffect(() => {
    fetchFilteredCompanies();
  }, [fetchFilteredCompanies]);

  // Liste unique des villes pour le filtre
  const cities = useMemo(() => {
    return Array.from(new Set(companies.map(c => c.city).filter(Boolean))) as string[];
  }, [companies]);

  // Statistiques
  const stats = useMemo(() => {
    const totalCompanies = companies.length;
    const verifiedCompanies = companies.filter(c => c.isVerified).length;
    const totalProducts = companies.reduce((sum, c) => sum + (c.totalProducts || 0), 0);
    const activeProducts = companies.reduce((sum, c) => sum + (c.activeProducts || 0), 0);
    const verificationRate = totalCompanies > 0 ? (verifiedCompanies / totalCompanies) * 100 : 0;
    
    return { 
      totalCompanies, 
      verifiedCompanies, 
      totalProducts, 
      activeProducts, 
      verificationRate 
    };
  }, [companies]);

  // Handlers
  const handlePageChange = (newPage: number) => setCurrentPage(newPage);
  
  const handleRefresh = () => {
    clearError();
    fetchFilteredCompanies();
  };
  
  const handleViewCompany = (company: Company) => {
    setSelectedCompany(company);
    setShowDetailModal(true);
  };
  
  const handleEditCompany = (company: Company) => {
    // TODO: Implémenter l'édition via updateCompanyStatus ou updateCompany
    console.log('Édition à implémenter:', company);
  };
  
  const handleDeleteClick = (companyId: string) => {
    setCompanyToDelete(companyId);
    setShowDeleteConfirm(true);
  };
  
  const handleConfirmDelete = async () => {
    if (companyToDelete && isAdmin) {
      const success = await deleteCompany(companyToDelete);
      if (success) {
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
  
  const handleVerifyClick = (company: Company) => {
    setCompanyToVerify(company);
    setShowVerifyConfirm(true);
  };
  
  const handleConfirmVerify = async () => {
    if (companyToVerify && isAdmin) {
      await updateCompanyStatus(companyToVerify.id, { 
        isVerified: !companyToVerify.isVerified 
      });
      handleRefresh();
      
      if (selectedCompany?.id === companyToVerify.id) {
        setSelectedCompany({ 
          ...selectedCompany, 
          isVerified: !companyToVerify.isVerified 
        });
      }
    }
    setShowVerifyConfirm(false);
    setCompanyToVerify(null);
  };
  
  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterCity('all');
    setFilterVerified('all');
  };

  const isLoading = authLoading || (companiesLoading && companies.length === 0);
  const totalPages = Math.ceil(total / limit);

  // Vérification des droits admin
  if (!isAdmin && !authLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <Alert variant='destructive' className='max-w-md'>
          <AlertCircle className='h-4 w-4' />
          <AlertTitle>Accès refusé</AlertTitle>
          <AlertDescription>Vous n'avez pas les droits d'administration pour accéder à cette page.</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoading) return <CompaniesLoader />;

  return (
    <div className='min-h-screen'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex items-center justify-between'>
            <div>
              <h1 className='text-3xl font-bold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent'>
                Gestion des entreprises
              </h1>
              <p className='text-gray-500 mt-1'>Gérez toutes les entreprises inscrites sur la plateforme</p>
            </div>
            <div className='flex items-center gap-3'>
              <Button variant='outline' onClick={handleRefresh} disabled={companiesLoading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${companiesLoading ? 'animate-spin' : ''}`} />
                Actualiser
              </Button>
              <Button>
                <Plus className='h-4 w-4 mr-2' />
                Nouvelle entreprise
              </Button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant='destructive' className='mb-6'>
            <AlertCircle className='h-4 w-4' />
            <AlertTitle>Erreur</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8'>
          <StatCard title='Total entreprises' value={stats.totalCompanies} icon={Building2} />
          <StatCard 
            title='Entreprises vérifiées' 
            value={stats.verifiedCompanies} 
            trend={`${Math.round(stats.verificationRate)}%`} 
            icon={CheckCircle} 
          />
          <StatCard title='Total produits' value={stats.totalProducts} icon={Package} />
          <StatCard title='Produits actifs' value={stats.activeProducts} icon={TrendingUp} />
        </div>

        {/* Filters */}
        <Card className='mb-8'>
          <CardContent className='p-6'>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input 
                  placeholder='Rechercher par nom...' 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)} 
                  className='pl-10' 
                />
              </div>
              
              <Select value={filterCity} onValueChange={setFilterCity}>
                <SelectTrigger>
                  <MapPin className='h-4 w-4 mr-2' />
                  <SelectValue placeholder='Toutes les villes' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Toutes les villes</SelectItem>
                  {cities.map(city => (
                    <SelectItem key={city} value={city!}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={filterVerified} onValueChange={setFilterVerified}>
                <SelectTrigger>
                  <Shield className='h-4 w-4 mr-2' />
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
                <Button variant='ghost' size='sm' onClick={handleResetFilters}>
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
              <CardTitle className='text-xl text-gray-500 mb-2'>Aucune entreprise trouvée</CardTitle>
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
              Page {page} sur {totalPages} - {total} entreprise{total !== 1 ? 's' : ''}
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
                let pageNum = totalPages <= 5 
                  ? i + 1 
                  : (page <= 3 
                    ? i + 1 
                    : (page >= totalPages - 2 
                      ? totalPages - 4 + i 
                      : page - 2 + i));
                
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
        title={companyToVerify?.isVerified ? 'Retirer la vérification' : "Vérifier l'entreprise"}
        message={companyToVerify?.isVerified
          ? 'Êtes-vous sûr de vouloir retirer la vérification de cette entreprise ?'
          : 'Êtes-vous sûr de vouloir vérifier cette entreprise ? Cela augmentera sa crédibilité sur la plateforme.'}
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