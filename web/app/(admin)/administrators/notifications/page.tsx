'use client';

import { useState, useEffect } from 'react';
import {
  Bell,
  Search,
  Filter,
  Download,
  Plus,
  CheckCircle,
  XCircle,
  Trash2,
  RefreshCw,
  Settings,
  Mail,
  Check,
  Clock,
  AlertTriangle,
  Info,
  User,
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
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
import { useNotifications } from '@/src/hooks/useNotifications';
import {
  NotificationResponse,
  NotificationType,
  NotificationStatus,
} from '@/src/types/notifications.types';

export default function NotificationsPage() {
  const {
    notifications,
    total,
    unreadCount,
    preferences,
    isLoading,
    isAdmin,
    canManageNotifications,
    fetchNotifications,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getPreferences,
    updatePreferences,
    clearError,
  } = useNotifications();

  const [selectedNotification, setSelectedNotification] =
    useState<NotificationResponse | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<
    'all' | keyof typeof NotificationType
  >('all');
  const [filterStatus, setFilterStatus] = useState<
    'all' | keyof typeof NotificationStatus
  >('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notificationToDelete, setNotificationToDelete] = useState<
    string | null
  >(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 10;

  // Fetch notifications on mount and when filters change
  useEffect(() => {
    if (canManageNotifications) {
      const query: any = { page: currentPage, limit: PAGE_LIMIT };
      if (searchTerm) query.search = searchTerm;
      if (filterType !== 'all') query.type = filterType;
      if (filterStatus !== 'all') query.status = filterStatus;
      fetchNotifications(query);
      getPreferences();
    }
  }, [
    currentPage,
    searchTerm,
    filterType,
    filterStatus,
    canManageNotifications,
    fetchNotifications,
    getPreferences,
  ]);

  // Handle refresh
  const handleRefresh = () => {
    clearError();
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterType !== 'all') query.type = filterType;
    if (filterStatus !== 'all') query.status = filterStatus;
    fetchNotifications(query);
    getPreferences();
  };

  // Handle delete
  const handleDeleteClick = (notificationId: string) => {
    setNotificationToDelete(notificationId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (notificationToDelete) {
      const result = await deleteNotification(notificationToDelete);
      if (result.error) {
        console.error('Delete error:', result.error);
      } else {
        setSelectedNotification(null);
      }
    }
    setShowDeleteConfirm(false);
    setNotificationToDelete(null);
  };

  // Handle mark as read
  const handleMarkAsRead = async (notificationId: string) => {
    const result = await markAsRead({ notificationId });
    if (result.error) {
      console.error('Mark as read error:', result.error);
    }
  };

  // Handle mark all as read
  const handleMarkAllAsRead = async () => {
    const result = await markAllAsRead();
    if (result.error) {
      console.error('Mark all as read error:', result.error);
    }
  };

  // Get notification type label
  const getTypeLabel = (type: NotificationType) => {
    const labels: Record<NotificationType, string> = {
      DELIVERY: 'Livraison',
      ORDER_STATUS: 'Statut Commande',
      STOCK_ALERT: 'Alerte Stock',
      SYSTEM: 'Système',
      MARKETING: 'Marketing',
    };
    return labels[type] || type;
  };

  // Get notification status label
  const getStatusLabel = (status: NotificationStatus) => {
    const labels: Record<NotificationStatus, string> = {
      PENDING: 'En attente',
      SENT: 'Envoyé',
      FAILED: 'Échoué',
      READ: 'Lu',
    };
    return labels[status] || status;
  };

  // Get notification status color
  const getStatusColor = (
    status: NotificationStatus
  ): 'secondary' | 'warning' | 'success' | 'destructive' => {
    const colors: Record<
      NotificationStatus,
      'secondary' | 'warning' | 'success' | 'destructive'
    > = {
      PENDING: 'warning',
      SENT: 'success',
      FAILED: 'destructive',
      READ: 'secondary',
    };
    return colors[status] || 'secondary';
  };

  // Get notification type icon
  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'DELIVERY':
        return <Mail className='h-4 w-4 text-blue-500' />;
      case 'ORDER_STATUS':
        return <CheckCircle className='h-4 w-4 text-green-500' />;
      case 'STOCK_ALERT':
        return <AlertTriangle className='h-4 w-4 text-orange-500' />;
      case 'SYSTEM':
        return <Settings className='h-4 w-4 text-gray-500' />;
      case 'MARKETING':
        return <Info className='h-4 w-4 text-purple-500' />;
      default:
        return <Bell className='h-4 w-4 text-gray-400' />;
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Show loader while fetching
  if (isLoading && notifications.length === 0) {
    return <AdministratorsLoader />;
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Notifications</h1>
          <p className='text-gray-600'>
            Gérez toutes les notifications de la plateforme
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
          {unreadCount > 0 && (
            <Button variant='outline' onClick={handleMarkAllAsRead}>
              <Check className='h-4 w-4 mr-2' />
              Tout marquer comme lu
            </Button>
          )}
          <Button variant='outline'>
            <Download className='h-4 w-4 mr-2' />
            Exporter
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Notifications
            </CardTitle>
            <Bell className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>{total}</div>
            <p className='text-sm text-gray-600'>Toutes les notifications</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Non lues
            </CardTitle>
            <Mail className='h-4 w-4 text-orange-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {unreadCount}
            </div>
            <p className='text-sm text-gray-600'>Notifications non lues</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Envoyées
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-green-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {notifications.filter(n => n.status === 'SENT').length}
            </div>
            <p className='text-sm text-gray-600'>Notifications envoyées</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Échouées
            </CardTitle>
            <XCircle className='h-4 w-4 text-red-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {notifications.filter(n => n.status === 'FAILED').length}
            </div>
            <p className='text-sm text-gray-600'>Notifications échouées</p>
          </CardContent>
        </Card>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Notifications List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Toutes les Notifications</CardTitle>
              <Badge variant={unreadCount > 0 ? 'warning' : 'secondary'}>
                {unreadCount} non lues
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher une notification...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              <div className='grid grid-cols-2 gap-2'>
                <Select
                  value={filterType}
                  onValueChange={(
                    value: 'all' | keyof typeof NotificationType
                  ) => setFilterType(value)}
                >
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Type' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les types</SelectItem>
                    <SelectItem value='DELIVERY'>Livraison</SelectItem>
                    <SelectItem value='ORDER_STATUS'>
                      Statut Commande
                    </SelectItem>
                    <SelectItem value='STOCK_ALERT'>Alerte Stock</SelectItem>
                    <SelectItem value='SYSTEM'>Système</SelectItem>
                    <SelectItem value='MARKETING'>Marketing</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={filterStatus}
                  onValueChange={(
                    value: 'all' | keyof typeof NotificationStatus
                  ) => setFilterStatus(value)}
                >
                  <SelectTrigger>
                    <Clock className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les statuts</SelectItem>
                    <SelectItem value='PENDING'>En attente</SelectItem>
                    <SelectItem value='SENT'>Envoyé</SelectItem>
                    <SelectItem value='FAILED'>Échoué</SelectItem>
                    <SelectItem value='READ'>Lu</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Notifications List */}
            <div className='max-h-96 overflow-y-auto'>
              {notifications.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <Bell className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucune notification trouvée</p>
                </div>
              ) : (
                notifications.map((notification: NotificationResponse) => (
                  <div
                    key={notification.id}
                    onClick={() => setSelectedNotification(notification)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedNotification?.id === notification.id
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-start justify-between mb-2'>
                      <div className='flex-1 min-w-0'>
                        <div className='flex items-center space-x-2 mb-1'>
                          {notification.status === 'PENDING' && (
                            <div className='w-2 h-2 bg-blue-500 rounded-full' />
                          )}
                          <p className='font-medium text-gray-900 truncate'>
                            {notification.title}
                          </p>
                        </div>
                        <p className='text-sm text-gray-500 truncate'>
                          {notification.content}
                        </p>
                      </div>
                      {getTypeIcon(notification.type)}
                    </div>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center space-x-2'>
                        <Badge
                          variant={getStatusColor(notification.status)}
                          size='sm'
                        >
                          {getStatusLabel(notification.status)}
                        </Badge>
                        <Badge variant='secondary' size='sm'>
                          {getTypeLabel(notification.type)}
                        </Badge>
                      </div>
                      <span className='text-xs text-gray-500'>
                        {formatDate(notification.createdAt)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Notification Detail */}
        <Card className='lg:col-span-2'>
          {selectedNotification ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center space-x-4'>
                    <div className='w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center'>
                      {getTypeIcon(selectedNotification.type)}
                    </div>
                    <div>
                      <CardTitle>{selectedNotification.title}</CardTitle>
                      <CardDescription>
                        {getTypeLabel(selectedNotification.type)}
                      </CardDescription>
                    </div>
                  </div>
                  <div className='flex items-center space-x-2'>
                    {selectedNotification.status === 'PENDING' && (
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() =>
                          handleMarkAsRead(selectedNotification.id)
                        }
                      >
                        <Check className='h-4 w-4 mr-2' />
                        Marquer lu
                      </Button>
                    )}
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => handleDeleteClick(selectedNotification.id)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Notification Status */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>Statut</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center space-x-2'>
                        <Badge
                          variant={getStatusColor(selectedNotification.status)}
                        >
                          {getStatusLabel(selectedNotification.status)}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>Type</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center space-x-2'>
                        {getTypeIcon(selectedNotification.type)}
                        <span className='font-medium'>
                          {getTypeLabel(selectedNotification.type)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Content */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Contenu</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className='font-medium whitespace-pre-wrap'>
                      {selectedNotification.content}
                    </p>
                  </CardContent>
                </Card>

                {/* User Info */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Destinataire</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='flex items-center space-x-2'>
                      <User className='h-4 w-4 text-gray-400' />
                      <div>
                        <p className='text-sm text-gray-600'>ID Utilisateur</p>
                        <p className='font-medium'>
                          {selectedNotification.userId}
                        </p>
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
                          {formatDate(selectedNotification.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Dernière mise à jour
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedNotification.updatedAt)}
                        </p>
                      </div>
                    </div>
                    {selectedNotification.sentAt && (
                      <div className='mt-2'>
                        <p className='text-sm text-gray-600'>Date d'envoi</p>
                        <p className='font-medium'>
                          {formatDate(selectedNotification.sentAt)}
                        </p>
                      </div>
                    )}
                    {selectedNotification.readAt && (
                      <div className='mt-2'>
                        <p className='text-sm text-gray-600'>Date de lecture</p>
                        <p className='font-medium'>
                          {formatDate(selectedNotification.readAt)}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className='flex items-center space-x-3'>
                  {selectedNotification.status === 'PENDING' && (
                    <Button
                      variant='outline'
                      onClick={() => handleMarkAsRead(selectedNotification.id)}
                    >
                      <Check className='h-4 w-4 mr-2' />
                      Marquer lu
                    </Button>
                  )}
                  <Button
                    variant='outline'
                    onClick={() => handleDeleteClick(selectedNotification.id)}
                  >
                    <Trash2 className='h-4 w-4 mr-2' />
                    Supprimer
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className='flex items-center justify-center h-96'>
              <div className='text-center text-gray-500'>
                <Bell className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                <p>Sélectionnez une notification pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title='Supprimer la notification'
        message='Êtes-vous sûr de vouloir supprimer cette notification ? Cette action est irréversible.'
        confirmLabel='Oui, supprimer'
        cancelLabel='Non, annuler'
        variant='danger'
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setNotificationToDelete(null);
        }}
      />
    </div>
  );
}
