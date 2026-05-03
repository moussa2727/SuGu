'use client';

import { useState, useEffect } from 'react';
import {
  Package,
  Search,
  Filter,
  Eye,
  Download,
  Plus,
  CheckCircle,
  XCircle,
  Settings,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  History,
  Bell,
  Shield,
  Lock,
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
import { useStock } from '@/src/hooks/useStock';
import { useAuthStore } from '@/src/stores/authStore';
import {
  StockMovementResponse,
  StockAlertResponse,
  StockMovementType,
} from '@/src/types/stock.types';

export default function StockPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  const {
    movements,
    movementsMeta,
    alerts,
    alertsMeta,
    stats,
    isLoading,
    fetchMovementHistory,
    fetchStockAlerts,
    fetchStockStats,
    resolveAlert,
    clearError,
  } = useStock();

  const [selectedMovement, setSelectedMovement] =
    useState<StockMovementResponse | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<StockAlertResponse | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<'movements' | 'alerts'>(
    'movements'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<
    'all' | keyof typeof StockMovementType
  >('all');
  const [filterResolved, setFilterResolved] = useState<
    'all' | 'resolved' | 'unresolved'
  >('all');
  const [showResolveConfirm, setShowResolveConfirm] = useState(false);
  const [alertToResolve, setAlertToResolve] = useState<string | null>(null);
  const [currentPage] = useState(1);
  const PAGE_LIMIT = 20;

  // Fetch data on mount and when filters change
  useEffect(() => {
    const movementQuery: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) movementQuery.search = searchTerm;
    if (filterType !== 'all') movementQuery.type = filterType;
    fetchMovementHistory(movementQuery);

    const alertQuery: any = { page: currentPage, limit: PAGE_LIMIT };
    if (filterResolved !== 'all')
      alertQuery.isResolved = filterResolved === 'resolved';
    fetchStockAlerts(alertQuery);

    fetchStockStats();
  }, [
    currentPage,
    searchTerm,
    filterType,
    filterResolved,
    fetchMovementHistory,
    fetchStockAlerts,
    fetchStockStats,
  ]);

  // Handle refresh
  const handleRefresh = () => {
    clearError();
    const movementQuery: any = { page: 1, limit: PAGE_LIMIT };
    if (searchTerm) movementQuery.search = searchTerm;
    if (filterType !== 'all') movementQuery.type = filterType;
    fetchMovementHistory(movementQuery);

    const alertQuery: any = { page: 1, limit: PAGE_LIMIT };
    if (filterResolved !== 'all')
      alertQuery.isResolved = filterResolved === 'resolved';
    fetchStockAlerts(alertQuery);

    fetchStockStats();
  };

  const handleConfirmResolve = async () => {
    if (alertToResolve) {
      const result = await resolveAlert(alertToResolve);
      if (result.error) {
        console.error('Resolve error:', result.error);
      } else {
        setSelectedAlert(null);
      }
    }
    setShowResolveConfirm(false);
    setAlertToResolve(null);
  };

  const handleResolveClick = (alertId: string) => {
    setAlertToResolve(alertId);
    setShowResolveConfirm(true);
  };

  // Get movement type label
  const getMovementTypeLabel = (type: StockMovementType) => {
    const labels: Record<StockMovementType, string> = {
      ADD: 'Ajout',
      REMOVE: 'Retrait',
      ORDER: 'Commande',
      RETURN: 'Retour',
      RESTOCK: 'Réapprovisionnement',
      ADJUST: 'Ajustement',
    };
    return labels[type] || type;
  };

  // Get movement type icon
  const getMovementTypeIcon = (type: StockMovementType) => {
    switch (type) {
      case 'ADD':
      case 'RESTOCK':
        return <ArrowUp className='h-4 w-4 text-green-500' />;
      case 'REMOVE':
      case 'ORDER':
        return <ArrowDown className='h-4 w-4 text-red-500' />;
      case 'RETURN':
        return <RefreshCw className='h-4 w-4 text-blue-500' />;
      case 'ADJUST':
        return <Settings className='h-4 w-4 text-orange-500' />;
      default:
        return <Package className='h-4 w-4 text-gray-400' />;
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
  if (isLoading && movements.length === 0 && alerts.length === 0) {
    return <AdministratorsLoader />;
  }

  // Accès réservé aux administrateurs
  if (!isAdmin) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[60vh] space-y-4'>
        <div className='bg-red-100 p-4 rounded-full'>
          <Shield className='h-16 w-16 text-red-600' />
        </div>
        <h2 className='text-2xl font-bold text-gray-900'>Accès Réservé</h2>
        <p className='text-gray-600 text-center max-w-md'>
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          administrateurs peuvent gérer le stock.
        </p>
        <div className='flex items-center space-x-2 text-sm text-gray-500'>
          <Lock className='h-4 w-4' />
          <span>Rôle requis: ADMIN</span>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Stock</h1>
          <p className='text-gray-600'>
            Gérez les mouvements de stock et les alertes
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
            Mouvement de Stock
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className='grid grid-cols-1 md:grid-cols-5 gap-6'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Total Produits
              </CardTitle>
              <Package className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.totalProducts}
              </div>
              <p className='text-sm text-gray-600'>Tous les produits</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Stock Faible
              </CardTitle>
              <AlertTriangle className='h-4 w-4 text-orange-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.lowStockProducts}
              </div>
              <p className='text-sm text-gray-600'>Alertes actives</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Rupture
              </CardTitle>
              <XCircle className='h-4 w-4 text-red-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.outOfStockProducts}
              </div>
              <p className='text-sm text-gray-600'>Hors stock</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Mouvements
              </CardTitle>
              <History className='h-4 w-4 text-blue-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.totalMovements}
              </div>
              <p className='text-sm text-gray-600'>Total mouvements</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Alertes
              </CardTitle>
              <Bell className='h-4 w-4 text-purple-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.alertsCount}
              </div>
              <p className='text-sm text-gray-600'>Alertes totales</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Movements/Alerts List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <div className='flex items-center space-x-2'>
                <Button
                  variant={activeTab === 'movements' ? 'default' : 'outline'}
                  size='sm'
                  onClick={() => setActiveTab('movements')}
                >
                  <History className='h-4 w-4 mr-2' />
                  Mouvements
                </Button>
                <Button
                  variant={activeTab === 'alerts' ? 'default' : 'outline'}
                  size='sm'
                  onClick={() => setActiveTab('alerts')}
                >
                  <Bell className='h-4 w-4 mr-2' />
                  Alertes
                </Button>
              </div>
              <Badge
                variant={activeTab === 'movements' ? 'success' : 'secondary'}
              >
                {activeTab === 'movements'
                  ? movementsMeta?.total || 0
                  : alertsMeta?.total || 0}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              {activeTab === 'movements' ? (
                <Select
                  value={filterType}
                  onValueChange={(
                    value: 'all' | keyof typeof StockMovementType
                  ) => setFilterType(value)}
                >
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Type' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les types</SelectItem>
                    <SelectItem value='ADD'>Ajout</SelectItem>
                    <SelectItem value='REMOVE'>Retrait</SelectItem>
                    <SelectItem value='ORDER'>Commande</SelectItem>
                    <SelectItem value='RETURN'>Retour</SelectItem>
                    <SelectItem value='RESTOCK'>Réapprovisionnement</SelectItem>
                    <SelectItem value='ADJUST'>Ajustement</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Select
                  value={filterResolved}
                  onValueChange={(value: 'all' | 'resolved' | 'unresolved') =>
                    setFilterResolved(value)
                  }
                >
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous</SelectItem>
                    <SelectItem value='resolved'>Résolues</SelectItem>
                    <SelectItem value='unresolved'>Non résolues</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* List */}
            <div className='max-h-96 overflow-y-auto'>
              {activeTab === 'movements' ? (
                movements.length === 0 ? (
                  <div className='p-8 text-center text-gray-500'>
                    <History className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                    <p>Aucun mouvement trouvé</p>
                  </div>
                ) : (
                  movements.map((movement: StockMovementResponse) => (
                    <div
                      key={movement.id}
                      onClick={() => setSelectedMovement(movement)}
                      className={`p-4 border-b cursor-pointer transition-colors ${
                        selectedMovement?.id === movement.id
                          ? 'bg-blue-50 border-blue-200'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className='flex items-center space-x-3 mb-2'>
                        <div className='w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center overflow-hidden'>
                          {movement.product.photoUrl ? (
                            <img
                              src={movement.product.photoUrl}
                              alt={movement.product.name}
                              className='w-full h-full object-cover'
                            />
                          ) : (
                            <Package className='h-5 w-5 text-blue-600' />
                          )}
                        </div>
                        <div className='flex-1 min-w-0'>
                          <p className='font-medium text-gray-900 truncate'>
                            {movement.product.name}
                          </p>
                          <p className='text-sm text-gray-500 truncate'>
                            {getMovementTypeLabel(movement.type)}
                          </p>
                        </div>
                        {getMovementTypeIcon(movement.type)}
                      </div>
                      <div className='flex items-center justify-between'>
                        <Badge variant='secondary' size='sm'>
                          {movement.quantity} unités
                        </Badge>
                        <span className='text-xs text-gray-500'>
                          {formatDate(movement.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))
                )
              ) : alerts.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <Bell className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucune alerte trouvée</p>
                </div>
              ) : (
                alerts.map((alert: StockAlertResponse) => (
                  <div
                    key={alert.id}
                    onClick={() => setSelectedAlert(alert)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedAlert?.id === alert.id
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-center space-x-3 mb-2'>
                      <div className='w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center overflow-hidden'>
                        {alert.product.photoUrl ? (
                          <img
                            src={alert.product.photoUrl}
                            alt={alert.product.name}
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <AlertTriangle className='h-5 w-5 text-orange-600' />
                        )}
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-gray-900 truncate'>
                          {alert.product.name}
                        </p>
                        <p className='text-sm text-gray-500 truncate'>
                          Stock: {alert.currentStock} / {alert.threshold}
                        </p>
                      </div>
                      {alert.isResolved ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <AlertTriangle className='h-4 w-4 text-orange-500' />
                      )}
                    </div>
                    <div className='flex items-center justify-between'>
                      <Badge
                        variant={alert.isResolved ? 'success' : 'warning'}
                        size='sm'
                      >
                        {alert.isResolved ? 'Résolue' : 'En attente'}
                      </Badge>
                      <span className='text-xs text-gray-500'>
                        {formatDate(alert.createdAt)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Detail View */}
        <Card className='lg:col-span-2'>
          {activeTab === 'movements' && selectedMovement ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center space-x-4'>
                    <div className='w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center overflow-hidden'>
                      {selectedMovement.product.photoUrl ? (
                        <img
                          src={selectedMovement.product.photoUrl}
                          alt={selectedMovement.product.name}
                          className='w-full h-full object-cover'
                        />
                      ) : (
                        <Package className='h-8 w-8 text-blue-600' />
                      )}
                    </div>
                    <div>
                      <CardTitle>{selectedMovement.product.name}</CardTitle>
                      <CardDescription>
                        {selectedMovement.product.slug}
                      </CardDescription>
                    </div>
                  </div>
                  <div className='flex items-center space-x-2'>
                    <Button variant='outline' size='sm'>
                      <Eye className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Movement Info */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Informations du Mouvement
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        {getMovementTypeIcon(selectedMovement.type)}
                        <div>
                          <p className='text-sm text-gray-600'>Type</p>
                          <p className='font-medium'>
                            {getMovementTypeLabel(selectedMovement.type)}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <Package className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Quantité</p>
                          <p className='font-medium'>
                            {selectedMovement.quantity}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <TrendingUp className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Stock avant</p>
                          <p className='font-medium'>
                            {selectedMovement.oldStock}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <TrendingUp className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Stock après</p>
                          <p className='font-medium'>
                            {selectedMovement.newStock}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Additional Info */}
                {selectedMovement.reason && (
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>Raison</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className='font-medium'>{selectedMovement.reason}</p>
                    </CardContent>
                  </Card>
                )}

                {selectedMovement.reference && (
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>Référence</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className='font-medium'>
                        {selectedMovement.reference}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Dates */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Dates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div>
                      <p className='text-sm text-gray-600'>Date du mouvement</p>
                      <p className='font-medium'>
                        {formatDate(selectedMovement.createdAt)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </>
          ) : activeTab === 'alerts' && selectedAlert ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center space-x-4'>
                    <div className='w-16 h-16 bg-orange-100 rounded-xl flex items-center justify-center overflow-hidden'>
                      {selectedAlert.product.photoUrl ? (
                        <img
                          src={selectedAlert.product.photoUrl}
                          alt={selectedAlert.product.name}
                          className='w-full h-full object-cover'
                        />
                      ) : (
                        <AlertTriangle className='h-8 w-8 text-orange-600' />
                      )}
                    </div>
                    <div>
                      <CardTitle>{selectedAlert.product.name}</CardTitle>
                      <CardDescription>
                        {selectedAlert.product.slug}
                      </CardDescription>
                    </div>
                  </div>
                  <div className='flex items-center space-x-2'>
                    {!selectedAlert.isResolved && (
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleResolveClick(selectedAlert.id)}
                      >
                        <CheckCircle className='h-4 w-4 mr-2' />
                        Résoudre
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Alert Info */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Informations de l'Alerte
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <Package className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Stock actuel</p>
                          <p className='font-medium'>
                            {selectedAlert.currentStock}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <AlertTriangle className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>
                            Seuil d'alerte
                          </p>
                          <p className='font-medium'>
                            {selectedAlert.threshold}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Message */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Message</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className='font-medium'>{selectedAlert.message}</p>
                  </CardContent>
                </Card>

                {/* Status */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Statut</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='flex items-center space-x-2'>
                      {selectedAlert.isResolved ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <AlertTriangle className='h-4 w-4 text-orange-500' />
                      )}
                      <Badge
                        variant={
                          selectedAlert.isResolved ? 'success' : 'warning'
                        }
                      >
                        {selectedAlert.isResolved ? 'Résolue' : 'En attente'}
                      </Badge>
                    </div>
                    {selectedAlert.resolvedAt && (
                      <div className='mt-2'>
                        <p className='text-sm text-gray-600'>Résolue le</p>
                        <p className='font-medium'>
                          {formatDate(selectedAlert.resolvedAt)}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Dates */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Dates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div>
                      <p className='text-sm text-gray-600'>Date de création</p>
                      <p className='font-medium'>
                        {formatDate(selectedAlert.createdAt)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </>
          ) : (
            <CardContent className='flex items-center justify-center h-96'>
              <div className='text-center text-gray-500'>
                {activeTab === 'movements' ? (
                  <>
                    <History className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                    <p>Sélectionnez un mouvement pour voir les détails</p>
                  </>
                ) : (
                  <>
                    <Bell className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                    <p>Sélectionnez une alerte pour voir les détails</p>
                  </>
                )}
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Resolve Confirmation Modal */}
      <ConfirmModal
        isOpen={showResolveConfirm}
        title="Résoudre l'alerte"
        message='Êtes-vous sûr de vouloir marquer cette alerte comme résolue ?'
        confirmLabel='Oui, résoudre'
        cancelLabel='Non, annuler'
        variant='info'
        onConfirm={handleConfirmResolve}
        onCancel={() => {
          setShowResolveConfirm(false);
          setAlertToResolve(null);
        }}
      />
    </div>
  );
}
