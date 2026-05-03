'use client';

import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  Shield,
  UserCheck,
  UserX,
  Clock,
  Eye,
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useUsers } from '@/src/hooks/useUsers';
import { UserRole } from '@/src/types/auth.types';

export default function AdminUsersPage() {
  const {
    users,
    isLoading,
    isAdmin,
    fetchUsers,
    getUser,
    createUser,
    adminUpdateUser,
    deleteUser,
    updateUserRole,
    activateUser,
    deactivateUser,
    suspendUserTemporarily,
    bulkActivate,
    bulkDeactivate,
    bulkDelete,
    fetchStatistics,
  } = useUsers();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 10;

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // Role change form data
  const [roleFormData, setRoleFormData] = useState({
    role: 'CLIENT' as UserRole,
    reason: '',
  });

  // Form data
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'CLIENT' as UserRole,
  });

  useEffect(() => {
    if (isAdmin) {
      const query: any = { page: currentPage, limit: PAGE_LIMIT };
      if (searchTerm) query.search = searchTerm;
      if (filterRole !== 'all') query.role = filterRole;
      if (filterStatus === 'active') query.isActive = true;
      if (filterStatus === 'inactive') query.isActive = false;
      fetchUsers(query);
      loadStatistics();
    }
  }, [isAdmin, currentPage, searchTerm, filterRole, filterStatus, fetchUsers]);

  const loadStatistics = async () => {
    const result = await fetchStatistics();
    if (result.data) {
      setStatistics(result.data);
    } else {
      console.log('DEBUG: No statistics data available');
    }
  };

  const getRoleColor = (
    role: UserRole
  ): 'success' | 'info' | 'warning' | 'destructive' | 'secondary' => {
    switch (role) {
      case 'ADMIN':
        return 'destructive';
      case 'MANAGER':
        return 'warning';
      case 'CLIENT':
        return 'success';
      default:
        return 'secondary';
    }
  };

  const getRoleLabel = (role: UserRole) => {
    const labels: Record<UserRole, string> = {
      ADMIN: 'Admin',
      MANAGER: 'Manager',
      CLIENT: 'Client',
    };
    return labels[role] || role;
  };

  const getStatusColor = (
    isActive: boolean,
    canLogin: boolean
  ): 'success' | 'info' | 'warning' | 'destructive' | 'secondary' => {
    if (!isActive) return 'destructive';
    if (!canLogin) return 'warning';
    return 'success';
  };

  const getStatusLabel = (isActive: boolean, canLogin: boolean) => {
    if (!isActive) return 'Inactif';
    if (!canLogin) return 'Suspendu';
    return 'Actif';
  };

  const handleSelectUser = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === users?.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users?.map(u => u.id) || []);
    }
  };

  const handleBulkActivate = async () => {
    if (selectedUsers.length === 0) return;
    await bulkActivate(selectedUsers);
    setSelectedUsers([]);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleBulkDeactivate = async () => {
    if (selectedUsers.length === 0) return;
    await bulkDeactivate(selectedUsers);
    setSelectedUsers([]);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleBulkDelete = async () => {
    if (selectedUsers.length === 0) return;
    await bulkDelete(selectedUsers);
    setSelectedUsers([]);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleActivate = async (userId: string) => {
    await activateUser(userId);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleDeactivate = async (userId: string) => {
    await deactivateUser(userId);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleSuspend = async (userId: string) => {
    const suspendUntil = new Date();
    suspendUntil.setHours(suspendUntil.getHours() + 24);
    await suspendUserTemporarily(userId, suspendUntil);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleDelete = async (userId: string) => {
    await deleteUser(userId);
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterRole !== 'all') query.role = filterRole;
    if (filterStatus === 'active') query.isActive = true;
    if (filterStatus === 'inactive') query.isActive = false;
    fetchUsers(query);
  };

  const handleView = async (userId: string) => {
    const result = await getUser(userId);
    if (result.data) {
      setSelectedUser(result.data);
      setShowViewModal(true);
    }
  };

  const handleCreate = async () => {
    const result = await createUser(formData);
    if (result.data) {
      setShowCreateModal(false);
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
        role: 'CLIENT' as UserRole,
      });
      fetchUsers({ page: currentPage, limit: PAGE_LIMIT });
    }
  };

  const handleEdit = async () => {
    if (!selectedUser) return;
    const result = await adminUpdateUser(selectedUser.id, formData);
    if (result.data) {
      setShowEditModal(false);
      setSelectedUser(null);
      fetchUsers({ page: currentPage, limit: PAGE_LIMIT });
    }
  };

  const openEditModal = (user: any) => {
    setSelectedUser(user);
    setFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      password: '',
      role: user.role,
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (user: any) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (selectedUser) {
      await handleDelete(selectedUser.id);
      setShowDeleteModal(false);
      setSelectedUser(null);
    }
  };

  const openRoleModal = (user: any) => {
    setSelectedUser(user);
    setRoleFormData({
      role: user.role,
      reason: '',
    });
    setShowRoleModal(true);
  };

  const handleRoleChange = async () => {
    if (!selectedUser) return;
    const result = await updateUserRole(selectedUser.id, roleFormData);
    if (result.data) {
      setShowRoleModal(false);
      setSelectedUser(null);
      setRoleFormData({ role: 'CLIENT' as UserRole, reason: '' });
      const query: any = { page: currentPage, limit: PAGE_LIMIT };
      if (searchTerm) query.search = searchTerm;
      if (filterRole !== 'all') query.role = filterRole;
      if (filterStatus === 'active') query.isActive = true;
      if (filterStatus === 'inactive') query.isActive = false;
      fetchUsers(query);
    }
  };

  if (isLoading && !users) {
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

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>
            Gestion des Utilisateurs
          </h1>
          <p className='text-gray-600'>
            Gérez tous les utilisateurs de la plateforme
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button
            variant='outline'
            onClick={() => {
              const query: any = { page: currentPage, limit: PAGE_LIMIT };
              if (searchTerm) query.search = searchTerm;
              if (filterRole !== 'all') query.role = filterRole;
              if (filterStatus === 'active') query.isActive = true;
              if (filterStatus === 'inactive') query.isActive = false;
              fetchUsers(query);
            }}
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className='h-4 w-4 mr-2' />
            Nouvel Utilisateur
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {statistics && (
        <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Total Utilisateurs
              </CardTitle>
              <Users className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {statistics.total}
              </div>
              <p className='text-sm text-gray-600'>Total</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Actifs
              </CardTitle>
              <CheckCircle className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {statistics.active}
              </div>
              <p className='text-sm text-gray-600'>En ligne</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Inactifs
              </CardTitle>
              <XCircle className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {statistics.inactive}
              </div>
              <p className='text-sm text-gray-600'>Désactivés</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Par Rôle
              </CardTitle>
              <Shield className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='space-y-1'>
                {Object.entries(statistics.byRole || {}).map(
                  ([role, count]) => (
                    <div key={role} className='flex justify-between text-xs'>
                      <span className='text-gray-500'>{role}</span>
                      <span className='font-medium'>{count as number}</span>
                    </div>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bulk Actions */}
      {selectedUsers.length > 0 && (
        <Card>
          <CardContent className='pt-6'>
            <div className='flex items-center justify-between'>
              <span className='text-sm text-gray-600'>
                {selectedUsers.length} utilisateur(s) sélectionné(s)
              </span>
              <div className='flex items-center space-x-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleBulkActivate}
                >
                  <UserCheck className='h-4 w-4 mr-2' />
                  Activer
                </Button>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleBulkDeactivate}
                >
                  <UserX className='h-4 w-4 mr-2' />
                  Désactiver
                </Button>
                <Button
                  variant='destructive'
                  size='sm'
                  onClick={handleBulkDelete}
                >
                  <Trash2 className='h-4 w-4 mr-2' />
                  Supprimer
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Users List */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle>Liste des Utilisateurs</CardTitle>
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
              <Select value={filterRole} onValueChange={setFilterRole}>
                <SelectTrigger className='w-40'>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous les rôles</SelectItem>
                  <SelectItem value='ADMIN'>Admins</SelectItem>
                  <SelectItem value='MANAGER'>Managers</SelectItem>
                  <SelectItem value='CLIENT'>Clients</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className='w-40'>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous les statuts</SelectItem>
                  <SelectItem value='active'>Actifs</SelectItem>
                  <SelectItem value='inactive'>Inactifs</SelectItem>
                  <SelectItem value='suspended'>Suspendus</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {users && users.length > 0 ? (
            <div className='space-y-4'>
              <div className='flex items-center space-x-2 mb-4'>
                <input
                  type='checkbox'
                  checked={
                    selectedUsers.length === users?.length && users?.length > 0
                  }
                  onChange={handleSelectAll}
                  className='w-4 h-4'
                />
                <span className='text-sm text-gray-600'>Tout sélectionner</span>
              </div>
              {users.map(user => (
                <div
                  key={user.id}
                  className='p-4 border rounded-lg hover:bg-gray-50 transition-colors'
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex items-start space-x-4 flex-1'>
                      <input
                        type='checkbox'
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => handleSelectUser(user.id)}
                        className='w-4 h-4 mt-1'
                      />
                      <div className='flex-1'>
                        <div className='flex items-center space-x-3 mb-2'>
                          <span className='font-medium text-gray-900'>
                            {user.fullName}
                          </span>
                          <Badge variant={getRoleColor(user.role)} size='sm'>
                            <Shield className='h-3 w-3 mr-1' />
                            {getRoleLabel(user.role)}
                          </Badge>
                          <Badge
                            variant={getStatusColor(
                              user.isActive,
                              user.canLogin
                            )}
                            size='sm'
                          >
                            {getStatusLabel(user.isActive, user.canLogin)}
                          </Badge>
                        </div>
                        <p className='text-sm text-gray-600 mb-2'>
                          {user.email}
                        </p>
                        <div className='flex items-center space-x-4 text-sm text-gray-500'>
                          <span>Tel: {user.phone}</span>
                          {user.lastLogin && (
                            <span className='flex items-center'>
                              <Clock className='h-3 w-3 mr-1' />
                              {new Date(user.lastLogin).toLocaleDateString(
                                'fr-FR'
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleView(user.id)}
                      >
                        <Eye className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => openEditModal(user)}
                      >
                        <Edit className='h-4 w-4' />
                      </Button>
                      {user.role !== 'ADMIN' && (
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => openRoleModal(user)}
                        >
                          <Shield className='h-4 w-4' />
                        </Button>
                      )}
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleActivate(user.id)}
                      >
                        <UserCheck className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleDeactivate(user.id)}
                      >
                        <UserX className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleSuspend(user.id)}
                      >
                        <Clock className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='destructive'
                        size='sm'
                        onClick={() => openDeleteModal(user)}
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
              <Users className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun utilisateur trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Créer un utilisateur</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label>Prénom</Label>
                  <Input
                    value={formData.firstName}
                    onChange={e =>
                      setFormData({ ...formData, firstName: e.target.value })
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <Label>Nom</Label>
                  <Input
                    value={formData.lastName}
                    onChange={e =>
                      setFormData({ ...formData, lastName: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className='space-y-2'>
                <Label>Email</Label>
                <Input
                  type='email'
                  value={formData.email}
                  onChange={e =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
              <div className='space-y-2'>
                <Label>Téléphone</Label>
                <Input
                  value={formData.phone}
                  onChange={e =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
              </div>
              <div className='space-y-2'>
                <Label>Mot de passe</Label>
                <Input
                  type='password'
                  value={formData.password}
                  onChange={e =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                />
              </div>
              <div className='space-y-2'>
                <Label>Rôle</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='CLIENT'>Client</SelectItem>
                    <SelectItem value='MANAGER'>Manager</SelectItem>
                    <SelectItem value='ADMIN'>Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => {
                    setShowCreateModal(false);
                    setFormData({
                      firstName: '',
                      lastName: '',
                      email: '',
                      phone: '',
                      password: '',
                      role: 'CLIENT' as UserRole,
                    });
                  }}
                >
                  Annuler
                </Button>
                <Button onClick={handleCreate}>Créer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Modifier l'utilisateur</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label>Prénom</Label>
                  <Input
                    value={formData.firstName}
                    onChange={e =>
                      setFormData({ ...formData, firstName: e.target.value })
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <Label>Nom</Label>
                  <Input
                    value={formData.lastName}
                    onChange={e =>
                      setFormData({ ...formData, lastName: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className='space-y-2'>
                <Label>Email</Label>
                <Input
                  type='email'
                  value={formData.email}
                  onChange={e =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
              <div className='space-y-2'>
                <Label>Téléphone</Label>
                <Input
                  value={formData.phone}
                  onChange={e =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
              </div>
              <div className='space-y-2'>
                <Label>Nouveau mot de passe (optionnel)</Label>
                <Input
                  type='password'
                  value={formData.password}
                  onChange={e =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder='Laisser vide pour ne pas changer'
                />
              </div>
              <div className='space-y-2'>
                <Label>Rôle</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='CLIENT'>Client</SelectItem>
                    <SelectItem value='MANAGER'>Manager</SelectItem>
                    <SelectItem value='ADMIN'>Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedUser(null);
                  }}
                >
                  Annuler
                </Button>
                <Button onClick={handleEdit}>Enregistrer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* View User Modal */}
      {showViewModal && selectedUser && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Détails de l'utilisateur</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <p className='text-sm text-gray-600'>Nom complet</p>
                  <p className='font-medium'>{selectedUser.fullName}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Email</p>
                  <p className='font-medium'>{selectedUser.email}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Téléphone</p>
                  <p className='font-medium'>{selectedUser.phone}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Rôle</p>
                  <Badge variant={getRoleColor(selectedUser.role)}>
                    {getRoleLabel(selectedUser.role)}
                  </Badge>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Statut</p>
                  <Badge
                    variant={getStatusColor(
                      selectedUser.isActive,
                      selectedUser.canLogin
                    )}
                  >
                    {getStatusLabel(
                      selectedUser.isActive,
                      selectedUser.canLogin
                    )}
                  </Badge>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Dernière connexion</p>
                  <p className='font-medium'>
                    {selectedUser.lastLogin
                      ? new Date(selectedUser.lastLogin).toLocaleDateString(
                          'fr-FR'
                        )
                      : 'Jamais'}
                  </p>
                </div>
              </div>
              <div className='flex justify-end'>
                <Button onClick={() => setShowViewModal(false)}>Fermer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete User Modal */}
      {showDeleteModal && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Supprimer l'utilisateur</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <p className='text-gray-600'>
                Êtes-vous sûr de vouloir supprimer l'utilisateur{' '}
                {selectedUser?.fullName} ?
              </p>
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelectedUser(null);
                  }}
                >
                  Annuler
                </Button>
                <Button variant='destructive' onClick={confirmDelete}>
                  Supprimer
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Role Change Modal */}
      {showRoleModal && selectedUser && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Changer le rôle de {selectedUser.fullName}</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div>
                <Label htmlFor='role'>Nouveau rôle</Label>
                <Select
                  value={roleFormData.role}
                  onValueChange={value =>
                    setRoleFormData({
                      ...roleFormData,
                      role: value as UserRole,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder='Sélectionner un rôle' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='CLIENT'>Client</SelectItem>
                    <SelectItem value='MANAGER'>Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {roleFormData.role === 'CLIENT' && (
                <div>
                  <Label htmlFor='reason'>Raison de la rétrogradation *</Label>
                  <Input
                    id='reason'
                    placeholder='Raison de la rétrogradation'
                    value={roleFormData.reason}
                    onChange={e =>
                      setRoleFormData({
                        ...roleFormData,
                        reason: e.target.value,
                      })
                    }
                  />
                  <p className='text-xs text-gray-500 mt-1'>
                    La rétrogradation désactivera tous les produits et
                    supprimera les données du manager
                  </p>
                </div>
              )}
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => {
                    setShowRoleModal(false);
                    setSelectedUser(null);
                    setRoleFormData({ role: 'CLIENT' as UserRole, reason: '' });
                  }}
                >
                  Annuler
                </Button>
                <Button onClick={handleRoleChange}>Confirmer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
