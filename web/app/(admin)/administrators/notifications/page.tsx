"use client";

import React, { useState } from "react";
import { useNotifications } from "@/src/hooks/useNotifications";
import type {
  Notification,
  NotificationType,
  NotificationStatus,
} from "@/src/types/notification";

// ============================================================================
// COMPOSANTS INTERNES UTILES (À adapter selon vos composants UI existants)
// ============================================================================

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
}

// Exemple de Modal de confirmation pour éviter les erreurs de type
const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <p className="mt-2 text-sm text-gray-500">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PAGE PRINCIPALE
// ============================================================================
export default function NotificationsAdminPage() {
  // 1. Consommation du Hook personnalisé
  const {
    notifications,
    statistics,
    isLoading,
    error,
    currentPage,
    totalPages,
    filters,
    fetchNotifications,
    deleteNotification,
    deleteAllNotifications,
    markAsRead,
    markAllAsRead,
    setFilters,
    setPage,
    clearError,
  } = useNotifications();

  // 2. États locaux pour la gestion des Modals et sélections
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState<boolean>(false);
  const [selectedNotificationId, setSelectedNotificationId] = useState<
    string | null
  >(null);

  // 3. Handlers d'actions
  const handleDeleteClick = (id: string) => {
    setSelectedNotificationId(id);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (selectedNotificationId) {
      await deleteNotification(selectedNotificationId);
      setShowDeleteModal(false);
      setSelectedNotificationId(null);
    }
  };

  const handleConfirmDeleteAll = async () => {
    await deleteAllNotifications();
    setShowDeleteAllModal(false);
  };

  const handleFilterChange = (key: keyof typeof filters, value: any) => {
    setFilters({
      ...filters,
      [key]: value === "ALL" ? undefined : value,
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Gestion des Notifications
          </h1>
          <p className="text-gray-500 text-sm">
            Visualisez, filtrez et gérez les alertes système et utilisateurs.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => markAllAsRead()}
            className="px-4 py-2 text-sm font-medium border border-gray-300 rounded-md hover:bg-gray-50 transition"
            disabled={isLoading}
          >
            Tout marquer comme lu
          </button>
          <button
            onClick={() => setShowDeleteAllModal(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition"
            disabled={isLoading}
          >
            Tout supprimer
          </button>
        </div>
      </div>

      {/* Section Statistiques */}
      {statistics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-white border border-gray-100 rounded-xl shadow-sm">
            <span className="text-xs font-medium text-gray-400 uppercase">
              Total
            </span>
            <p className="text-2xl font-semibold mt-1">{statistics.total}</p>
          </div>
          <div className="p-4 bg-white border border-gray-100 rounded-xl shadow-sm">
            <span className="text-xs font-medium text-blue-500 uppercase">
              Non lues
            </span>
            <p className="text-2xl font-semibold text-blue-600 mt-1">
              {statistics.unread}
            </p>
          </div>
          <div className="p-4 bg-white border border-gray-100 rounded-xl shadow-sm">
            <span className="text-xs font-medium text-green-500 uppercase">
              Envoyées
            </span>
            <p className="text-2xl font-semibold text-green-600 mt-1">
              {statistics.sent}
            </p>
          </div>
          <div className="p-4 bg-white border border-gray-100 rounded-xl shadow-sm">
            <span className="text-xs font-medium text-red-500 uppercase">
              Échouées
            </span>
            <p className="text-2xl font-semibold text-red-600 mt-1">
              {statistics.failed}
            </p>
          </div>
        </div>
      )}

      {/* Gestion des erreurs globales */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md flex justify-between items-center text-red-700 text-sm">
          <span>{error}</span>
          <button
            onClick={clearError}
            className="font-bold underline hover:text-red-900"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Zone de Filtres */}
      <div className="p-4 bg-white border border-gray-200 rounded-xl flex flex-wrap gap-4 items-center">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-500">Type</label>
          <select
            onChange={(e) => handleFilterChange("type", e.target.value)}
            className="border border-gray-300 rounded-md p-1.5 text-sm min-w-45"
          >
            <option value="ALL">Tous les types</option>
            <option value="ORDER_STATUS">Commandes</option>
            <option value="DELIVERY">Livraisons</option>
            <option value="STOCK_ALERT">Stock</option>
            <option value="SYSTEM">Système</option>
            <option value="PROMOTION">Promotions</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-500">
            Statut d'envoi
          </label>
          <select
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="border border-gray-300 rounded-md p-1.5 text-sm min-w-45"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PENDING">En attente</option>
            <option value="SENT">Envoyé</option>
            <option value="FAILED">Échoué</option>
          </select>
        </div>
      </div>

      {/* Liste / Tableau des notifications */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">
            Chargement des notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            Aucune notification trouvée.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-medium">
                  <th className="p-4">Titre & Message</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">État</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {notifications.map((notification: Notification) => (
                  <tr
                    key={notification.id}
                    className="hover:bg-gray-50/70 transition"
                  >
                    <td className="p-4 max-w-md">
                      <p
                        className={`font-medium ${!notification.isRead ? "text-gray-900 font-bold" : "text-gray-600"}`}
                      >
                        {notification.title}
                      </p>
                      <p className="text-gray-500 text-xs mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                        {notification.type}
                      </span>
                    </td>
                    <td className="p-4">
                      {notification.isRead ? (
                        <span className="text-xs text-gray-400">Lu</span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-600">
                          Nouveau
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`text-xs font-medium ${
                          notification.status === "SENT"
                            ? "text-green-600"
                            : notification.status === "FAILED"
                              ? "text-red-600"
                              : "text-amber-600"
                        }`}
                      >
                        {notification.status}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {!notification.isRead && (
                        <button
                          onClick={() => markAsRead(notification.id)}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Marquer lu
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteClick(notification.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Page {currentPage} sur {totalPages}
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1 || isLoading}
                className="px-3 py-1 text-xs font-medium border border-gray-300 rounded hover:bg-white disabled:opacity-50"
              >
                Précédent
              </button>
              <button
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages || isLoading}
                className="px-3 py-1 text-xs font-medium border border-gray-300 rounded hover:bg-white disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals de Confirmation de fin de page */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedNotificationId(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Supprimer la notification"
        description="Êtes-vous sûr de vouloir supprimer cette notification ? Cette action est définitive."
      />

      <ConfirmModal
        isOpen={showDeleteAllModal}
        onClose={() => setShowDeleteAllModal(false)}
        onConfirm={handleConfirmDeleteAll}
        title="Supprimer TOUTES les notifications"
        description="Attention ! Vous allez purger l'intégralité de vos notifications. Êtes-vous absolument sûr ?"
      />
    </div>
  );
}
