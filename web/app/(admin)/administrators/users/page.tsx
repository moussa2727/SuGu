"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  Shield,
  UserCheck,
  Clock,
  Eye,
} from "lucide-react";
import ConfirmModal from "@/src/components/shared/confirm-modal";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { useAuth } from "@/src/hooks/useAuth";
import { useUsers } from "@/src/hooks/useUsers";
import type { User, UserRole, UserQueryParams } from "@/src/types/auth";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";

  const {
    users,
    total,
    stats: userStats,
    fetchUsers,
    fetchUserById,
    createUser,
    updateUser,
    deleteUser,
    updateUserStatus,
    updateUserRole,
    suspendUser,
    unsuspendUser,
    fetchStats,
    clearError,
  } = useUsers();

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendDuration, setSuspendDuration] = useState(24);
  const [suspendReason, setSuspendReason] = useState("");
  const [statusAction, setStatusAction] = useState<"activate" | "deactivate">(
    "activate",
  );
  const [editFormData, setEditFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [createFormData, setCreateFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    role: "CLIENT" as UserRole,
  });

  const LIMIT = 10;

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Charger les utilisateurs
  const loadUsers = useCallback(() => {
    const params: UserQueryParams = {
      page: currentPage,
      limit: LIMIT,
    };
    if (debouncedSearch) params.search = debouncedSearch;
    if (filterRole !== "all") params.role = filterRole as UserRole;
    if (filterStatus === "active") params.isActive = true;
    if (filterStatus === "inactive") params.isActive = false;
    fetchUsers(params);
  }, [currentPage, debouncedSearch, filterRole, filterStatus, fetchUsers]);

  useEffect(() => {
    if (isAdmin) {
      loadUsers();
      fetchStats(); // Appel direct, pas d'attente de résultat
    }
  }, [isAdmin, loadUsers, fetchStats]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filterRole, filterStatus]);

  const handleRefresh = () => {
    clearError();
    loadUsers();
    fetchStats();
  };

  const handleViewUser = async (userId: string) => {
    const user = await fetchUserById(userId);
    if (user) {
      setSelectedUser(user);
      setShowViewModal(true);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
    });
    setShowEditModal(true);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    const result = await updateUser(selectedUser.id, editFormData);
    if (result) {
      setShowEditModal(false);
      setSelectedUser(null);
      loadUsers();
      fetchStats();
    }
  };

  const handleCreateUser = async (formData: any) => {
    setIsSubmitting(true);

    try {
      const result = await createUser(formData);

      if (result) {
        toast.success("Utilisateur créé avec succès");
        await fetchUsers(); // Rafraîchir la liste des utilisateurs
        setIsModalOpen(false); // Fermer le modal
        // Réinitialiser le formulaire si nécessaire
        resetForm();
      }
    } catch (error: any) {
      const errorMessage = error?.message || "Erreur lors de la création";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    if (selectedUser.id === currentUser?.id) {
      alert("Vous ne pouvez pas supprimer votre propre compte administrateur.");
      setShowDeleteModal(false);
      setSelectedUser(null);
      return;
    }
    const success = await deleteUser(selectedUser.id);
    if (success) {
      setShowDeleteModal(false);
      setSelectedUser(null);
      loadUsers();
      fetchStats();
    }
  };

  const handleStatusChange = async () => {
    if (!selectedUser) return;
    if (selectedUser.id === currentUser?.id) {
      alert(
        "Vous ne pouvez pas modifier le statut de votre propre compte administrateur.",
      );
      setShowStatusModal(false);
      setSelectedUser(null);
      return;
    }
    const isActive = statusAction === "activate";
    await updateUserStatus(selectedUser.id, { isActive });
    setShowStatusModal(false);
    setSelectedUser(null);
    loadUsers();
    fetchStats();
  };

  const handleSuspendUser = async () => {
    if (!selectedUser) return;
    if (selectedUser.id === currentUser?.id) {
      alert("Vous ne pouvez pas suspendre votre propre compte administrateur.");
      setShowSuspendModal(false);
      setSelectedUser(null);
      return;
    }
    const until = new Date();
    until.setHours(until.getHours() + suspendDuration);
    await suspendUser(selectedUser.id, until.toISOString(), suspendReason);
    setShowSuspendModal(false);
    setSelectedUser(null);
    setSuspendDuration(24);
    setSuspendReason("");
    loadUsers();
    fetchStats();
  };

  const handleUnsuspendUser = async (user: User) => {
    if (user.id === currentUser?.id) {
      alert("Vous ne pouvez pas modifier votre propre compte administrateur.");
      return;
    }
    await unsuspendUser(user.id);
    loadUsers();
    fetchStats();
  };

  const getRoleBadgeClass = (role: UserRole): string => {
    switch (role) {
      case "ADMIN":
        return "bg-red-100 text-red-700";
      case "MANAGER":
        return "bg-yellow-100 text-yellow-700";
      case "CLIENT":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getStatusBadgeClass = (
    isActive: boolean,
    logoutUntil?: string | null,
  ): string => {
    if (!isActive) return "bg-red-100 text-red-700";
    if (logoutUntil && new Date(logoutUntil) > new Date())
      return "bg-amber-100 text-amber-700";
    return "bg-green-100 text-green-700";
  };

  const getStatusLabel = (
    isActive: boolean,
    logoutUntil?: string | null,
  ): string => {
    if (!isActive) return "Inactif";
    if (logoutUntil && new Date(logoutUntil) > new Date()) return "Suspendu";
    return "Actif";
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gestion des Utilisateurs
          </h1>
          <p className="text-gray-500 text-sm">
            Gérez tous les utilisateurs de la plateforme
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            className="border-blue-200 hover:bg-blue-50"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Nouvel Utilisateur
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {userStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            title="Total"
            value={userStats.total}
            icon={Users}
            color="blue"
          />
          <StatCard
            title="Actifs"
            value={userStats.active}
            icon={CheckCircle}
            color="green"
          />
          <StatCard
            title="Inactifs"
            value={userStats.inactive}
            icon={XCircle}
            color="red"
          />
          <StatCard
            title="Admins"
            value={userStats.admin}
            icon={Shield}
            color="red"
          />
          <StatCard
            title="Managers"
            value={userStats.manager}
            icon={UserCheck}
            color="yellow"
          />
        </div>
      )}

      {/* Filters */}
      <Card className="border-blue-100 shadow-sm">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-blue-200"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrer par rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les rôles</SelectItem>
                <SelectItem value="ADMIN">Administrateurs</SelectItem>
                <SelectItem value="MANAGER">Managers</SelectItem>
                <SelectItem value="CLIENT">Clients</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrer par statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="inactive">Inactifs</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tableau */}
      <Card className="border-blue-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-blue-50 border-b border-blue-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Utilisateur
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Téléphone
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Rôle
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Statut
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Activité
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {!users || users.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    <Users className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                    <p>Aucun utilisateur trouvé</p>
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isCurrentUser = user.id === currentUser?.id;
                  return (
                    <tr key={user.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-xs font-medium text-blue-600">
                              {user.firstName?.charAt(0)}
                              {user.lastName?.charAt(0)}
                            </span>
                          </div>
                          <span className="font-medium">{user.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{user.email}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {user.phone || "N/A"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeClass(user.role)}`}
                        >
                          {user.role === "ADMIN"
                            ? "Admin"
                            : user.role === "MANAGER"
                              ? "Manager"
                              : "Client"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(user.isActive, user.logoutUntil)}`}
                        >
                          {getStatusLabel(user.isActive, user.logoutUntil)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {formatDate(user.lastLogin)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleViewUser(user.id)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-100"
                            title="Voir"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {!isCurrentUser && (
                            <>
                              <button
                                onClick={() => handleEditUser(user)}
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-100"
                                title="Modifier"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              {!user.isActive ? (
                                <button
                                  onClick={() => {
                                    setSelectedUser(user);
                                    setStatusAction("activate");
                                    setShowStatusModal(true);
                                  }}
                                  className="p-1.5 rounded-lg text-green-600 hover:bg-green-100"
                                  title="Activer"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </button>
                              ) : user.logoutUntil &&
                                new Date(user.logoutUntil) > new Date() ? (
                                <button
                                  onClick={() => handleUnsuspendUser(user)}
                                  className="p-1.5 rounded-lg text-green-600 hover:bg-green-100"
                                  title="Lever suspension"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </button>
                              ) : (
                                <>
                                  <button
                                    onClick={() => {
                                      setSelectedUser(user);
                                      setStatusAction("deactivate");
                                      setShowStatusModal(true);
                                    }}
                                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-100"
                                    title="Désactiver"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedUser(user);
                                      setShowSuspendModal(true);
                                    }}
                                    className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-100"
                                    title="Suspendre"
                                  >
                                    <Clock className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => {
                                  setSelectedUser(user);
                                  setShowDeleteModal(true);
                                }}
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-100"
                                title="Supprimer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4">
          <p className="text-sm text-gray-500">
            Page {currentPage} sur {totalPages} - {total} utilisateur
            {total !== 1 ? "s" : ""}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}

      {/* Modals - simplifiés */}
      {showViewModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-lg font-semibold">
                Détails de l'utilisateur
              </h2>
              <button onClick={() => setShowViewModal(false)}>✕</button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3 pb-3 border-b">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-lg font-semibold text-blue-600">
                    {selectedUser.firstName?.charAt(0)}
                    {selectedUser.lastName?.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="font-semibold">{selectedUser.fullName}</h3>
                  <p className="text-sm text-gray-500">{selectedUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500">Prénom</p>
                  <p className="font-medium">{selectedUser.firstName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Nom</p>
                  <p className="font-medium">{selectedUser.lastName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Téléphone</p>
                  <p className="font-medium">{selectedUser.phone || "N/A"}</p>
                </div>
                <div>
                  <p className="text-gray-500">Rôle</p>
                  <p className="font-medium">{selectedUser.role}</p>
                </div>
                <div>
                  <p className="text-gray-500">Statut</p>
                  <p className="font-medium">
                    {getStatusLabel(
                      selectedUser.isActive,
                      selectedUser.logoutUntil,
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Inscription</p>
                  <p className="font-medium">
                    {formatDate(selectedUser.createdAt)}
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 bg-gray-50 flex justify-end">
              <Button onClick={() => setShowViewModal(false)}>Fermer</Button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold">Modifier</h2>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Prénom</Label>
                  <Input
                    value={editFormData.firstName}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        firstName: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Nom</Label>
                  <Input
                    value={editFormData.lastName}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        lastName: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <Label>Téléphone</Label>
                <Input
                  value={editFormData.phone}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="p-4 bg-gray-50 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditModal(false)}>
                Annuler
              </Button>
              <Button onClick={handleUpdateUser} className="bg-blue-600">
                Enregistrer
              </Button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold">Créer</h2>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Prénom *</Label>
                  <Input
                    value={createFormData.firstName}
                    onChange={(e) =>
                      setCreateFormData({
                        ...createFormData,
                        firstName: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Nom *</Label>
                  <Input
                    value={createFormData.lastName}
                    onChange={(e) =>
                      setCreateFormData({
                        ...createFormData,
                        lastName: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={createFormData.email}
                  onChange={(e) =>
                    setCreateFormData({
                      ...createFormData,
                      email: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label>Téléphone *</Label>
                <Input
                  value={createFormData.phone}
                  onChange={(e) =>
                    setCreateFormData({
                      ...createFormData,
                      phone: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label>Mot de passe *</Label>
                <Input
                  type="password"
                  value={createFormData.password}
                  onChange={(e) =>
                    setCreateFormData({
                      ...createFormData,
                      password: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label>Rôle</Label>
                <Select
                  value={createFormData.role}
                  onValueChange={(v: UserRole) =>
                    setCreateFormData({ ...createFormData, role: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLIENT">Client</SelectItem>
                    <SelectItem value="MANAGER">Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="p-4 bg-gray-50 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCreateModal(false)}
              >
                Annuler
              </Button>
              <Button onClick={handleCreateUser} className="bg-blue-600">
                Créer
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={showStatusModal}
        title={statusAction === "activate" ? "Activer" : "Désactiver"}
        message={
          statusAction === "activate"
            ? "Activer cet utilisateur ?"
            : "Désactiver cet utilisateur ?"
        }
        confirmLabel={statusAction === "activate" ? "Activer" : "Désactiver"}
        cancelLabel="Annuler"
        variant={statusAction === "activate" ? "info" : "danger"}
        onConfirm={handleStatusChange}
        onCancel={() => {
          setShowStatusModal(false);
          setSelectedUser(null);
        }}
      />

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Supprimer"
        message={`Supprimer ${selectedUser?.fullName} ?`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
        onConfirm={handleDeleteUser}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedUser(null);
        }}
      />

      {showSuspendModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold">Suspendre</h2>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <Label>Durée</Label>
                <Select
                  value={suspendDuration.toString()}
                  onValueChange={(v) => setSuspendDuration(parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12 heures</SelectItem>
                    <SelectItem value="24">24 heures</SelectItem>
                    <SelectItem value="48">48 heures</SelectItem>
                    <SelectItem value="72">72 heures</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Raison</Label>
                <Input
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Raison..."
                />
              </div>
            </div>
            <div className="p-4 bg-gray-50 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSuspendModal(false);
                  setSelectedUser(null);
                }}
              >
                Annuler
              </Button>
              <Button onClick={handleSuspendUser} className="bg-amber-600">
                Suspendre
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    yellow: "bg-yellow-50 text-yellow-600",
  };
  return (
    <Card className="border-blue-100 shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          </div>
          <div
            className={`p-2 rounded-lg ${colors[color as keyof typeof colors]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function setIsSubmitting(arg0: boolean) {
  throw new Error("Function not implemented.");
}

function setIsModalOpen(arg0: boolean) {
  throw new Error("Function not implemented.");
}

function resetForm() {
  throw new Error("Function not implemented.");
}
