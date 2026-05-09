'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Package,
  Filter,
  CheckCircle,
  Settings,
  RefreshCw,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  History,
  Bell,
  Shield,
  Lock,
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
import { useStock } from '@/hooks/useStock';
import { useAuth } from '@/hooks/useAuth';
import type { 
  StockMovement, 
  StockAlert, 
  StockMovementType,
  StockHistoryQuery,
  StockAlertQuery,
} from '@/types/stock';

// Composant Loader simple
function StockLoader() {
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

export default function StockPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const {
    movements,
    alerts,
    stats,
    historyMeta,
    alertsMeta,
    isLoading: stockLoading,
    error,
    fetchMovementHistory,
    fetchStockAlerts,
    fetchStockStats,
    fetchCriticalStockView,
    resolveAlert,
    clearError,
  } = useStock();

  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<StockAlert | null>(null);
  const [activeTab, setActiveTab] = useState<'movements' | 'alerts'>('movements');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterResolved, setFilterResolved] = useState<string>('all');
  const [showResolveConfirm, setShowResolveConfirm] = useState(false);
  const [alertToResolve, setAlertToResolve] = useState<string | null>(null);
  const [currentPage] = useState(1);
  const LIMIT = 20;

  // Charger les données
  const loadData = useCallback(() => {
    const movementQuery: StockHistoryQuery = { page: currentPage, limit: LIMIT };
    // Note: search n'existe pas dans StockHistoryQuery, on utilise productId ou rien
    if (filterType !== 'all') movementQuery.type = filterType as StockMovementType;
    fetchMovementHistory(movementQuery);

    const alertQuery: StockAlertQuery = { page: currentPage, limit: LIMIT };
    if (filterResolved !== 'all') alertQuery.isResolved = filterResolved === 'resolved';
    fetchStockAlerts(alertQuery);

    fetchStockStats();
    fetchCriticalStockView();
  }, [currentPage, filterType, filterResolved, fetchMovementHistory, fetchStockAlerts, fetchStockStats, fetchCriticalStockView]);

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin, loadData]);

  const handleRefresh = () => {
    clearError();
    loadData();
  };

  const handleResolveClick = (alertId: string) => {
    setAlertToResolve(alertId);
    setShowResolveConfirm(true);
  };

  const handleConfirmResolve = async () => {
    if (alertToResolve) {
      await resolveAlert(alertToResolve);
      setSelectedAlert(null);
      loadData();
    }
    setShowResolveConfirm(false);
    setAlertToResolve(null);
  };

  const getMovementTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      IMPORT: 'Ajout',
      ORDER: 'Commande',
      ADJUSTMENT: 'Ajustement',
      RETURN: 'Retour',
    };
    return labels[type] || type;
  };

  const getMovementTypeIcon = (type: string) => {
    switch (type) {
      case 'IMPORT':
        return <ArrowUp className='h-4 w-4 text-green-500' />;
      case 'ORDER':
        return <ArrowDown className='h-4 w-4 text-red-500' />;
      case 'RETURN':
        return <RefreshCw className='h-4 w-4 text-blue-500' />;
      case 'ADJUSTMENT':
        return <Settings className='h-4 w-4 text-orange-500' />;
      default:
        return <Package className='h-4 w-4 text-gray-400' />;
    }
  };

  const formatDate = (dateString: string | Date) => {
    const d = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isLoading = authLoading || (stockLoading && movements?.length === 0 && alerts?.length === 0);

  if (isLoading) {
    return <StockLoader />;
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
          administrateurs peuvent gérer le stock.
        </p>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Lock className='h-4 w-4' />
          <span>Rôle requis: ADMIN</span>
        </div>
      </div>
    );
  }

  const totalMovements = historyMeta?.total || movements?.length || 0;
  const totalAlerts = alertsMeta?.total || alerts?.length || 0;

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Stock</h1>
          <p className='text-gray-600'>Gérez les mouvements de stock et les alertes</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
          <StatCard title="Total Produits" value={stats.totalProducts} icon={Package} color="indigo" />
          <StatCard title="Alertes" value={stats.unresolvedAlerts || 0} icon={Bell} color="purple" />
          <StatCard title="Valeur Stock" value={`${stats.totalStockValue.toLocaleString()} unités`} icon={Package} color="emerald" />
          <StatCard title="Mouvements" value={totalMovements} icon={History} color="blue" />
        </div>
      )}

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Movements/Alerts List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='-ml-6 flex items-center justify-around'>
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
              <Badge variant={activeTab === 'movements' ? 'default' : 'secondary'}>
                {activeTab === 'movements' ? totalMovements : totalAlerts}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              {activeTab === 'movements' ? (
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Type de mouvement' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les types</SelectItem>
                    <SelectItem value='IMPORT'>Ajout</SelectItem>
                    <SelectItem value='ORDER'>Commande</SelectItem>
                    <SelectItem value='ADJUSTMENT'>Ajustement</SelectItem>
                    <SelectItem value='RETURN'>Retour</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Select value={filterResolved} onValueChange={setFilterResolved}>
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut alerte' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous</SelectItem>
                    <SelectItem value='resolved'>Résolues</SelectItem>
                    <SelectItem value='unresolved'>Non résolues</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* List - Mouvements */}
            {activeTab === 'movements' && (
              <div className='max-h-[500px] overflow-y-auto'>
                {!movements || movements.length === 0 ? (
                  <div className='p-8 text-center text-gray-500'>
                    <History className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                    <p>Aucun mouvement trouvé</p>
                  </div>
                ) : (
                  movements.map((movement) => (
                    <div
                      key={movement.id}
                      onClick={() => setSelectedMovement(movement)}
                      className={`p-4 border-b cursor-pointer transition-colors ${
                        selectedMovement?.id === movement.id
                          ? 'bg-indigo-50 border-indigo-200'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className='flex items-center space-x-3 mb-2'>
                        <div className='w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center'>
                          <Package className='h-5 w-5 text-indigo-600' />
                        </div>
                        <div className='flex-1 min-w-0'>
                          <p className='font-medium text-gray-900 truncate'>
                            {movement.product?.name || 'Produit inconnu'}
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
                )}
              </div>
            )}

            {/* List - Alertes */}
            {activeTab === 'alerts' && (
              <div className='max-h-[500px] overflow-y-auto'>
                {!alerts || alerts.length === 0 ? (
                  <div className='p-8 text-center text-gray-500'>
                    <Bell className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                    <p>Aucune alerte trouvée</p>
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => setSelectedAlert(alert)}
                      className={`p-4 border-b cursor-pointer transition-colors ${
                        selectedAlert?.id === alert.id
                          ? 'bg-indigo-50 border-indigo-200'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className='flex items-center space-x-3 mb-2'>
                        <div className='w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center'>
                          <AlertTriangle className='h-5 w-5 text-orange-600' />
                        </div>
                        <div className='flex-1 min-w-0'>
                          <p className='font-medium text-gray-900 truncate'>
                            {alert.productName || 'Produit inconnu'}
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
                        <Badge variant={alert.isResolved ? 'default' : 'warning'} size='sm'>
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
            )}
          </CardContent>
        </Card>

        {/* Detail View - Mouvement */}
        <Card className='lg:col-span-2'>
          {activeTab === 'movements' && selectedMovement ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div>
                    <CardTitle>Détail du mouvement</CardTitle>
                    <CardDescription>
                      {selectedMovement.product?.name || 'Produit inconnu'}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                <div className='p-4 bg-gray-50 rounded-xl'>
                  <h3 className='font-medium text-gray-900 mb-3'>Informations</h3>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <p className='text-sm text-gray-500'>Type</p>
                      <p className='font-medium'>{getMovementTypeLabel(selectedMovement.type)}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Quantité</p>
                      <p className='font-medium'>{selectedMovement.quantity}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Stock avant</p>
                      <p className='font-medium'>{selectedMovement.oldStock}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Stock après</p>
                      <p className='font-medium'>{selectedMovement.newStock}</p>
                    </div>
                    {selectedMovement.reason && (
                      <div className='md:col-span-2'>
                        <p className='text-sm text-gray-500'>Raison</p>
                        <p className='font-medium'>{selectedMovement.reason}</p>
                      </div>
                    )}
                    {selectedMovement.reference && (
                      <div className='md:col-span-2'>
                        <p className='text-sm text-gray-500'>Référence</p>
                        <p className='font-medium'>{selectedMovement.reference}</p>
                      </div>
                    )}
                    <div className='md:col-span-2'>
                      <p className='text-sm text-gray-500'>Date</p>
                      <p className='font-medium'>{formatDate(selectedMovement.createdAt)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </>
          ) : activeTab === 'alerts' && selectedAlert ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div>
                    <CardTitle>Détail de l'alerte</CardTitle>
                    <CardDescription>{selectedAlert.productName || 'Produit inconnu'}</CardDescription>
                  </div>
                  {!selectedAlert.isResolved && (
                    <Button variant='outline' size='sm' onClick={() => handleResolveClick(selectedAlert.id)}>
                      <CheckCircle className='h-4 w-4 mr-2' />
                      Résoudre
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                <div className='p-4 bg-gray-50 rounded-xl'>
                  <h3 className='font-medium text-gray-900 mb-3'>Informations</h3>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <p className='text-sm text-gray-500'>Stock actuel</p>
                      <p className='font-medium'>{selectedAlert.currentStock}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Seuil d'alerte</p>
                      <p className='font-medium'>{selectedAlert.threshold}</p>
                    </div>
                    <div className='md:col-span-2'>
                      <p className='text-sm text-gray-500'>Message</p>
                      <p className='font-medium'>{selectedAlert.message}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Statut</p>
                      <Badge variant={selectedAlert.isResolved ? 'default' : 'warning'}>
                        {selectedAlert.isResolved ? 'Résolue' : 'En attente'}
                      </Badge>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Date de création</p>
                      <p className='font-medium'>{formatDate(selectedAlert.createdAt)}</p>
                    </div>
                    {selectedAlert.resolvedAt && (
                      <div>
                        <p className='text-sm text-gray-500'>Résolue le</p>
                        <p className='font-medium'>{formatDate(selectedAlert.resolvedAt)}</p>
                      </div>
                    )}
                  </div>
                </div>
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

// Composant StatCard interne
function StatCard({ title, value, icon: Icon, color }: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: 'text-indigo-600 bg-indigo-100',
    purple: 'text-purple-600 bg-purple-100',
    emerald: 'text-emerald-600 bg-emerald-100',
    blue: 'text-blue-600 bg-blue-100',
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