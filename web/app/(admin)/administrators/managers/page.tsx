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
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
import { ManagerLoader } from '@/src/components/shared/managers/manager-loader';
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
import { useUsers } from '@/src/hooks/useUsers';
import { UserResponseDto, UserRole } from '@/src/types/users.types';

export default function ManagersPage() {
  const {
    users,
    total,
    page,
    limit,
    isLoading,
    isAdmin,
    fetchUsers,
    updateUserStatus,
    deleteUser,
    clearError,
  } = useUsers();

  const [selectedManager, setSelectedManager] =
    useState<UserResponseDto | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'active' | 'inactive'
  >('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [managerToDelete, setManagerToDelete] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [managerToToggle, setManagerToToggle] =
    useState<UserResponseDto | null>(null);

  // Filter only managers
  const managers = users.filter(user => user.role === UserRole.MANAGER);

  // Fetch users on mount
  useEffect(() => {
    if (isAdmin) {
      fetchUsers({ page: 1, limit: 10, role: UserRole.MANAGER });
    }
  }, [isAdmin, fetchUsers]);

  // Filter managers
  const filteredManagers = managers.filter(manager => {
    const matchesSearch =
      manager.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manager.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manager.phone.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'active' && manager.isActive) ||
      (filterStatus === 'inactive' && !manager.isActive);

    return matchesSearch && matchesStatus;
  });

  // Get manager stats
  const getManagerStats = () => {
    const totalManagers = managers.length;
    const activeManagers = managers.filter(m => m.isActive).length;
    const inactiveManagers = totalManagers - activeManagers;
    const totalLogins = managers.reduce((sum, m) => sum + m.loginCount, 0);

    return {
      totalManagers,
      activeManagers,
      inactiveManagers,
      totalLogins,
    };
  };

  const { totalManagers, activeManagers, inactiveManagers, totalLogins } =
    getManagerStats();

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    if (isAdmin) {
      fetchUsers({ page: newPage, limit, role: UserRole.MANAGER });
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    if (isAdmin) {
      clearError();
      fetchUsers({ page, limit, role: UserRole.MANAGER });
    }
  };

  // Handle delete
  const handleDeleteClick = (managerId: string) => {
    setManagerToDelete(managerId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (managerToDelete && isAdmin) {
      const result = await deleteUser(managerToDelete);
      if (result.error) {
        console.error('Delete error:', result.error);
      } else {
        setSelectedManager(null);
      }
    }
    setShowDeleteConfirm(false);
    setManagerToDelete(null);
  };

  // Handle status toggle
  const handleStatusClick = (manager: UserResponseDto) => {
    setManagerToToggle(manager);
    setShowStatusConfirm(true);
  };

  const handleConfirmStatus = async () => {
    if (managerToToggle && isAdmin) {
      const result = await updateUserStatus(managerToToggle.id, {
        isActive: !managerToToggle.isActive,
      });
      if (result.error) {
        console.error('Status error:', result.error);
      } else if (result.data) {
        setSelectedManager(result.data);
      }
    }
    setShowStatusConfirm(false);
    setManagerToToggle(null);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Show loader while fetching
  if (isLoading && managers.length === 0) {
    return <ManagerLoader text='Chargement des gestionnaires...' />;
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
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Gestionnaires
            </CardTitle>
            <Users className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {totalManagers}
            </div>
            <p className='text-sm text-gray-600'>Tous les gestionnaires</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Actifs
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-green-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {activeManagers}
            </div>
            <p className='text-sm text-gray-600'>Gestionnaires actifs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Inactifs
            </CardTitle>
            <XCircle className='h-4 w-4 text-red-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {inactiveManagers}
            </div>
            <p className='text-sm text-gray-600'>Comptes inactifs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Connexions
            </CardTitle>
            <Shield className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {totalLogins}
            </div>
            <p className='text-sm text-gray-600'>Connexions totales</p>
          </CardContent>
        </Card>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Managers List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Tous les Gestionnaires</CardTitle>
              <Badge variant={activeManagers > 0 ? 'success' : 'secondary'}>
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
            <div className='max-h-96 overflow-y-auto'>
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
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-center space-x-3 mb-3'>
                      <div className='w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center'>
                        <span className='text-blue-600 font-medium'>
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
                      <div className='flex items-center space-x-2'>
                        <Badge
                          variant={manager.isActive ? 'success' : 'warning'}
                          size='sm'
                        >
                          {manager.isActive ? 'Actif' : 'Inactif'}
                        </Badge>
                        <span className='text-xs text-gray-500'>
                          {manager.loginCount} connexions
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {total > limit && (
              <div className='p-4 border-t flex items-center justify-between'>
                <p className='text-sm text-gray-600'>
                  Page {page} sur {Math.ceil(total / limit)}
                </p>
                <div className='flex items-center space-x-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= Math.ceil(total / limit)}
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
                    <div className='w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center'>
                      <span className='text-blue-600 text-xl font-bold'>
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
                {/* Status */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Statut du Compte
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-2'>
                          {selectedManager.isActive ? (
                            <CheckCircle className='h-4 w-4 text-green-500' />
                          ) : (
                            <XCircle className='h-4 w-4 text-red-500' />
                          )}
                          <Badge
                            variant={
                              selectedManager.isActive ? 'success' : 'warning'
                            }
                          >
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
                            Déconnecté jusqu'au{' '}
                            {formatDate(selectedManager.logoutUntil)}
                          </p>
                        )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Statistiques de Connexion
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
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
                    </CardContent>
                  </Card>
                </div>

                {/* Contact Information */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Informations de Contact
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <Mail className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Email</p>
                          <p className='font-medium'>{selectedManager.email}</p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <Phone className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Téléphone</p>
                          <p className='font-medium'>{selectedManager.phone}</p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <Shield className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Rôle</p>
                          <p className='font-medium'>{selectedManager.role}</p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <CheckCircle className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>
                            Peut se connecter
                          </p>
                          <p className='font-medium'>
                            {selectedManager.canLogin ? 'Oui' : 'Non'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Dates */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Dates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Date de création
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedManager.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Dernière mise à jour
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedManager.updatedAt)}
                        </p>
                      </div>
                      {selectedManager.lastLogin && (
                        <div>
                          <p className='text-sm text-gray-600'>
                            Dernière connexion
                          </p>
                          <p className='font-medium'>
                            {formatDate(selectedManager.lastLogin)}
                          </p>
                        </div>
                      )}
                      {selectedManager.lastLogout && (
                        <div>
                          <p className='text-sm text-gray-600'>
                            Dernière déconnexion
                          </p>
                          <p className='font-medium'>
                            {formatDate(selectedManager.lastLogout)}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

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
                  <Button
                    variant='outline'
                    onClick={() => handleStatusClick(selectedManager)}
                  >
                    {selectedManager.isActive ? (
                      <>
                        <XCircle className='h-4 w-4 mr-2' />
                        Désactiver le compte
                      </>
                    ) : (
                      <>
                        <CheckCircle className='h-4 w-4 mr-2' />
                        Activer le compte
                      </>
                    )}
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
        title={
          managerToToggle?.isActive
            ? 'Désactiver le compte'
            : 'Activer le compte'
        }
        message={
          managerToToggle?.isActive
            ? 'Êtes-vous sûr de vouloir désactiver ce compte ? Le gestionnaire ne pourra plus se connecter.'
            : 'Êtes-vous sûr de vouloir activer ce compte ? Le gestionnaire pourra se connecter.'
        }
        confirmLabel={
          managerToToggle?.isActive ? 'Oui, désactiver' : 'Oui, activer'
        }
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
