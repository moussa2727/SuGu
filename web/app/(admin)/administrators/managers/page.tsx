'use client';

import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Eye,
  Download,
  Plus,
  Mail,
  Phone,
  Shield,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  RefreshCw,
} from 'lucide-react';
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
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/hooks/useAuth';
import type { User, UserRole } from '@/types/auth';

// Composant Loader simple
function ManagerLoader() {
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

export default function ManagersPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const {
    users,
    total,
    page,
    limit,
    isLoading: usersLoading,
    error,
    fetchUsers,
    updateUserStatus,
    deleteUser,
    clearError,
  } = useUsers();

  const [selectedManager, setSelectedManager] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [managerToDelete, setManagerToDelete] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [managerToToggle, setManagerToToggle] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const LIMIT = 10;

  // Filtrer uniquement les managers
const managers = Array.isArray(users) ? users.filter(u => u.role === 'MANAGER') : [];

  // Charger les utilisateurs au montage
  useEffect(() => {
    if (isAdmin) {
      fetchUsers({ page: currentPage, limit: LIMIT, role: 'MANAGER' });
    }
  }, [isAdmin, fetchUsers, currentPage]);

  // Filtrer les managers par recherche et statut
  const filteredManagers = managers.filter(manager => {
    const matchesSearch =
      manager.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manager.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manager.phone?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'active' && manager.isActive) ||
      (filterStatus === 'inactive' && !manager.isActive);

    return matchesSearch && matchesStatus;
  });

  // Statistiques
  const totalManagers = managers.length;
  const activeManagers = managers.filter(m => m.isActive).length;
  const inactiveManagers = totalManagers - activeManagers;
  const totalLogins = managers.reduce((sum, m) => sum + m.loginCount, 0);
  const totalPages = Math.ceil(total / LIMIT);

  // Handler pagination
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Handler refresh
  const handleRefresh = () => {
    clearError();
    fetchUsers({ page: currentPage, limit: LIMIT, role: 'MANAGER' });
  };

  // Handler delete
  const handleDeleteClick = (managerId: string) => {
    setManagerToDelete(managerId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (managerToDelete && isAdmin) {
      await deleteUser(managerToDelete);
      setSelectedManager(null);
      fetchUsers({ page: currentPage, limit: LIMIT, role: 'MANAGER' });
    }
    setShowDeleteConfirm(false);
    setManagerToDelete(null);
  };

  // Handler status toggle
  const handleStatusClick = (manager: User) => {
    setManagerToToggle(manager);
    setShowStatusConfirm(true);
  };

  const handleConfirmStatus = async () => {
    if (managerToToggle && isAdmin && managerToToggle.id) {
      await updateUserStatus(managerToToggle.id, {
        isActive: !managerToToggle.isActive,
      });
      fetchUsers({ page: currentPage, limit: LIMIT, role: 'MANAGER' });
    }
    setShowStatusConfirm(false);
    setManagerToToggle(null);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const isLoading = authLoading || (usersLoading && managers.length === 0);

  if (isLoading) {
    return <ManagerLoader />;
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
          administrateurs peuvent gérer les gestionnaires.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Gestionnaires</h1>
          <p className='text-gray-600'>
            Gérez les comptes gestionnaires et leurs permissions
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
          <Button variant='outline'>
            <Download className='h-4 w-4 mr-2' />
            Exporter
          </Button>
          <Button>
            <Plus className='h-4 w-4 mr-2' />
            Nouveau Gestionnaire
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <StatCard 
          title="Total Gestionnaires" 
          value={totalManagers} 
          icon={Users} 
          color="indigo"
        />
        <StatCard 
          title="Actifs" 
          value={activeManagers} 
          icon={CheckCircle} 
          color="green"
        />
        <StatCard 
          title="Inactifs" 
          value={inactiveManagers} 
          icon={XCircle} 
          color="red"
        />
        <StatCard 
          title="Total Connexions" 
          value={totalLogins} 
          icon={Shield} 
          color="purple"
        />
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Managers List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Tous les Gestionnaires</CardTitle>
              <Badge variant={activeManagers > 0 ? 'default' : 'secondary'}>
                {activeManagers} actifs
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher un gestionnaire...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              <Select
                value={filterStatus}
                onValueChange={(value: 'all' | 'active' | 'inactive') =>
                  setFilterStatus(value)
                }
              >
                <SelectTrigger>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue placeholder='Statut' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous les statuts</SelectItem>
                  <SelectItem value='active'>Actifs</SelectItem>
                  <SelectItem value='inactive'>Inactifs</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Managers List */}
            <div className='max-h-[500px] overflow-y-auto'>
              {filteredManagers.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <Users className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucun gestionnaire trouvé</p>
                </div>
              ) : (
                filteredManagers.map(manager => (
                  <div
                    key={manager.id}
                    onClick={() => setSelectedManager(manager)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedManager?.id === manager.id
                        ? 'bg-indigo-50 border-indigo-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-center space-x-3 mb-3'>
                      <div className='w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center'>
                        <span className='text-indigo-600 font-medium'>
                          {manager.firstName.charAt(0)}
                          {manager.lastName.charAt(0)}
                        </span>
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-gray-900 truncate'>
                          {manager.fullName}
                        </p>
                        <p className='text-sm text-gray-500 truncate'>
                          {manager.email}
                        </p>
                      </div>
                      {manager.isActive ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <XCircle className='h-4 w-4 text-red-500' />
                      )}
                    </div>
                    <div className='flex items-center justify-between'>
                      <Badge variant={manager.isActive ? 'default' : 'secondary'} size='sm'>
                        {manager.isActive ? 'Actif' : 'Inactif'}
                      </Badge>
                      <span className='text-xs text-gray-500'>
                        {manager.loginCount} connexions
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className='p-4 border-t flex items-center justify-between'>
                <p className='text-sm text-gray-600'>
                  Page {currentPage} sur {totalPages}
                </p>
                <div className='flex items-center space-x-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Manager Detail */}
        <Card className='lg:col-span-2'>
          {selectedManager ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center space-x-4'>
                    <div className='w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center'>
                      <span className='text-indigo-600 text-xl font-bold'>
                        {selectedManager.firstName.charAt(0)}
                        {selectedManager.lastName.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <CardTitle>{selectedManager.fullName}</CardTitle>
                      <CardDescription>{selectedManager.email}</CardDescription>
                    </div>
                  </div>
                  <div className='flex items-center space-x-2'>
                    <Button variant='outline' size='sm'>
                      <Eye className='h-4 w-4' />
                    </Button>
                    <Button variant='outline' size='sm'>
                      <Edit className='h-4 w-4' />
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => handleDeleteClick(selectedManager.id)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Status Cards */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div className='p-4 bg-gray-50 rounded-xl'>
                    <p className='text-sm text-gray-500 mb-2'>Statut du Compte</p>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center space-x-2'>
                        {selectedManager.isActive ? (
                          <CheckCircle className='h-5 w-5 text-green-500' />
                        ) : (
                          <XCircle className='h-5 w-5 text-red-500' />
                        )}
                        <Badge variant={selectedManager.isActive ? 'default' : 'secondary'}>
                          {selectedManager.isActive ? 'Actif' : 'Inactif'}
                        </Badge>
                      </div>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleStatusClick(selectedManager)}
                      >
                        {selectedManager.isActive ? (
                          <>
                            <XCircle className='h-4 w-4 mr-2' />
                            Désactiver
                          </>
                        ) : (
                          <>
                            <CheckCircle className='h-4 w-4 mr-2' />
                            Activer
                          </>
                        )}
                      </Button>
                    </div>
                    {selectedManager.isTemporarilyLoggedOut &&
                      selectedManager.logoutUntil && (
                        <p className='text-xs text-gray-500 mt-2'>
                          Déconnecté jusqu'au {formatDate(selectedManager.logoutUntil)}
                        </p>
                      )}
                  </div>
                  <div className='p-4 bg-gray-50 rounded-xl'>
                    <p className='text-sm text-gray-500 mb-2'>Statistiques de Connexion</p>
                    <div className='flex items-center space-x-4'>
                      <div>
                        <p className='text-2xl font-bold text-gray-900'>
                          {selectedManager.loginCount}
                        </p>
                        <p className='text-sm text-gray-600'>Connexions</p>
                      </div>
                      <div>
                        <p className='text-2xl font-bold text-gray-900'>
                          {selectedManager.logoutCount || 0}
                        </p>
                        <p className='text-sm text-gray-600'>Déconnexions</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className='p-4 bg-gray-50 rounded-xl'>
                  <h3 className='font-medium text-gray-900 mb-3'>Informations de Contact</h3>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div className='flex items-center space-x-2'>
                      <Mail className='h-4 w-4 text-gray-400' />
                      <div>
                        <p className='text-sm text-gray-500'>Email</p>
                        <p className='font-medium'>{selectedManager.email}</p>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Phone className='h-4 w-4 text-gray-400' />
                      <div>
                        <p className='text-sm text-gray-500'>Téléphone</p>
                        <p className='font-medium'>{selectedManager.phone || 'Non renseigné'}</p>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Shield className='h-4 w-4 text-gray-400' />
                      <div>
                        <p className='text-sm text-gray-500'>Rôle</p>
                        <p className='font-medium'>{selectedManager.role}</p>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <CheckCircle className='h-4 w-4 text-gray-400' />
                      <div>
                        <p className='text-sm text-gray-500'>Peut se connecter</p>
                        <p className='font-medium'>
                          {selectedManager.canLogin ? 'Oui' : 'Non'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className='p-4 bg-gray-50 rounded-xl'>
                  <h3 className='font-medium text-gray-900 mb-3'>Dates</h3>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <p className='text-sm text-gray-500'>Date de création</p>
                      <p className='font-medium'>{formatDate(selectedManager.createdAt)}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Dernière mise à jour</p>
                      <p className='font-medium'>{formatDate(selectedManager.updatedAt)}</p>
                    </div>
                    {selectedManager.lastLogin && (
                      <div>
                        <p className='text-sm text-gray-500'>Dernière connexion</p>
                        <p className='font-medium'>{formatDate(selectedManager.lastLogin)}</p>
                      </div>
                    )}
                    {selectedManager.lastLogout && (
                      <div>
                        <p className='text-sm text-gray-500'>Dernière déconnexion</p>
                        <p className='font-medium'>{formatDate(selectedManager.lastLogout)}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className='flex items-center space-x-3'>
                  <Button variant='outline'>
                    <Edit className='h-4 w-4 mr-2' />
                    Modifier
                  </Button>
                  <Button variant='outline'>
                    <Mail className='h-4 w-4 mr-2' />
                    Envoyer un email
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className='flex items-center justify-center h-96'>
              <div className='text-center text-gray-500'>
                <Users className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                <p>Sélectionnez un gestionnaire pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title='Supprimer le gestionnaire'
        message='Êtes-vous sûr de vouloir supprimer ce gestionnaire ? Cette action est irréversible et supprimera également toutes les données associées.'
        confirmLabel='Oui, supprimer'
        cancelLabel='Non, annuler'
        variant='danger'
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setManagerToDelete(null);
        }}
      />

      {/* Status Confirmation Modal */}
      <ConfirmModal
        isOpen={showStatusConfirm}
        title={managerToToggle?.isActive ? 'Désactiver le compte' : 'Activer le compte'}
        message={
          managerToToggle?.isActive
            ? 'Êtes-vous sûr de vouloir désactiver ce compte ? Le gestionnaire ne pourra plus se connecter.'
            : 'Êtes-vous sûr de vouloir activer ce compte ? Le gestionnaire pourra se connecter.'
        }
        confirmLabel={managerToToggle?.isActive ? 'Oui, désactiver' : 'Oui, activer'}
        cancelLabel='Non, annuler'
        variant={managerToToggle?.isActive ? 'danger' : 'info'}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          setShowStatusConfirm(false);
          setManagerToToggle(null);
        }}
      />
    </div>
  );
}

// Composant StatCard interne
function StatCard({ title, value, icon: Icon, color }: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: 'text-indigo-600 bg-indigo-100',
    green: 'text-green-600 bg-green-100',
    red: 'text-red-600 bg-red-100',
    purple: 'text-purple-600 bg-purple-100',
  };

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium text-gray-600'>
          {title}
        </CardTitle>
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