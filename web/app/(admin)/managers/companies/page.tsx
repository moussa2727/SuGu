'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  Calendar,
  RefreshCw,
  Shield,
  Lock,
  Star,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Minus,
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  Percent,
  Store,
  CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardMetric,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { ManagerLoader } from '@/components/shared/managers/manager-loader';

// Types pour les stats du manager depuis les routes existantes
interface ManagerStatsDisplay {
  revenue: {
    total: number;
    today: number;
    thisMonth: number;
    thisYear: number;
  };
  orders: {
    total: number;
    today: number;
    thisMonth: number;
    averageOrderValue: number;
  };
  conversion: {
    cartToOrderRate: number;
    totalCarts: number;
    totalOrders: number;
  };
  topProducts: Array<{
    id: string;
    name: string;
    totalSold: number;
    revenue: number;
  }>;
  stock: {
    totalValue: number;
    lowStockCount: number;
    criticalStockCount: number;
    evolution: Array<{ date: string; quantity: number }>;
  };
  satisfaction: {
    averageRating: number;
    totalRatings: number;
    ratingDistribution: Record<number, number>;
  };
  commissions: {
    total: number;
    lastCommissionAmount: number;
    lastCommissionPeriod: string;
  };
}

export default function ManagerAnalyticsPage() {
  const { user, isAuthenticated } = useAuth();
  const isManager = user?.role === 'MANAGER';
  const hasManagerProfileId = !!user?.managerProfileId;

  const {
    dashboardStats,
    salesReport,
    topProducts,
    isLoading: analyticsLoading,
    error: analyticsError,
    fetchDashboardStats,
    fetchSalesReport,
    fetchTopProducts,
    fetchManagerDashboard,
    fetchManagerRevenueCalculation,
    fetchManagerCommissions,
    clearError,
  } = useAnalytics();

  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '30' | '90'>('30');
  const [managerStats, setManagerStats] = useState<ManagerStatsDisplay | null>(null);
  const [commissionsData, setCommissionsData] = useState<{
    totalCommission: number;
    pendingCommissions: number;
    ranking?: { rank: number; totalManagers: number; percentile: number };
  } | null>(null);
  const [revenueCalc, setRevenueCalc] = useState<{
    ca: number;
    averageOrderValue: number;
    conversionRate: number;
  } | null>(null);
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Calculer les dates de période
  const getPeriodDates = useCallback(() => {
    const days = parseInt(selectedPeriod);
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - days);
    return { fromISO: from.toISOString(), toISO: to.toISOString(), days };
  }, [selectedPeriod]);

  // Charger toutes les données du manager via les routes existantes
  const loadManagerData = useCallback(async () => {
    if (!isManager || !isAuthenticated) return;

    const { fromISO, toISO, days } = getPeriodDates();
    setLocalLoading(true);
    setLocalError(null);

    try {
      // Utiliser l'ID utilisateur - le backend utilise managerProfileId du token
      const managerId = user?.id;

      if (!managerId) {
        throw new Error("ID utilisateur non disponible");
      }

      // Charger les données en parallèle avec Promise.allSettled pour ne pas bloquer
      const results = await Promise.allSettled([
        // Dashboard stats globales (accessible aux managers)
        fetchDashboardStats().catch(e => { console.warn('Dashboard stats error:', e); return null; }),
        
        // Sales report
        fetchSalesReport(days).catch(e => { console.warn('Sales report error:', e); return null; }),
        
        // Top products
        fetchTopProducts(10).catch(e => { console.warn('Top products error:', e); return null; }),
        
        // Manager dashboard (route spécifique manager)
        fetchManagerDashboard(managerId, fromISO, toISO).catch(e => { 
          console.warn('Manager dashboard error:', e); 
          return null; 
        }),
        
        // Revenue calculation
        fetchManagerRevenueCalculation(managerId, fromISO, toISO).catch(e => { 
          console.warn('Revenue calculation error:', e); 
          return null; 
        }),
        
        // Commissions
        fetchManagerCommissions(managerId, selectedPeriod).catch(e => { 
          console.warn('Commissions error:', e); 
          return null; 
        }),
      ]);

      // Traiter les résultats
      const [, , , managerDashboardResult, revenueResult, commissionsResult] = results;

      // Manager Dashboard
      if (managerDashboardResult.status === 'fulfilled' && managerDashboardResult.value) {
        const dashboard = managerDashboardResult.value as any;
        setManagerStats({
          revenue: {
            total: dashboard.revenue?.total || 0,
            today: dashboard.revenue?.today || 0,
            thisMonth: dashboard.revenue?.thisMonth || 0,
            thisYear: dashboard.revenue?.thisYear || 0,
          },
          orders: {
            total: dashboard.orders?.total || 0,
            today: dashboard.orders?.today || 0,
            thisMonth: dashboard.orders?.thisMonth || 0,
            averageOrderValue: dashboard.orders?.averageOrderValue || 0,
          },
          conversion: {
            cartToOrderRate: dashboard.conversion?.cartToOrderRate || 0,
            totalCarts: dashboard.conversion?.totalCarts || 0,
            totalOrders: dashboard.conversion?.totalOrders || 0,
          },
          topProducts: dashboard.topProducts || [],
          stock: dashboard.stock || {
            totalValue: 0,
            lowStockCount: 0,
            criticalStockCount: 0,
            evolution: [],
          },
          satisfaction: dashboard.satisfaction || {
            averageRating: 0,
            totalRatings: 0,
            ratingDistribution: {},
          },
          commissions: dashboard.commissions || {
            total: 0,
            lastCommissionAmount: 0,
            lastCommissionPeriod: 'Aucune commission',
          },
        });
      }

      // Revenue Calculation
      if (revenueResult.status === 'fulfilled' && revenueResult.value) {
        setRevenueCalc(revenueResult.value);
      }

      // Commissions
      if (commissionsResult.status === 'fulfilled' && commissionsResult.value) {
        const commissions = commissionsResult.value as any;
        setCommissionsData({
          totalCommission: commissions.totalCommission || 0,
          pendingCommissions: commissions.pendingCommissions || 0,
          ranking: commissions.ranking,
        });
      }

    } catch (err) {
      console.error('Error loading manager data:', err);
      setLocalError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setLocalLoading(false);
    }
  }, [isManager, isAuthenticated, user?.id, getPeriodDates, fetchDashboardStats, fetchSalesReport, fetchTopProducts, fetchManagerDashboard, fetchManagerRevenueCalculation, fetchManagerCommissions, selectedPeriod]);

  // Chargement initial et rechargement périodique
  useEffect(() => {
    if (isManager && isAuthenticated && hasManagerProfileId) {
      loadManagerData();
    }
  }, [isManager, isAuthenticated, hasManagerProfileId, selectedPeriod, loadManagerData]);

  const handleRefresh = () => {
    clearError();
    loadManagerData();
  };

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0);
  };

  const formatPercentage = (value: number) => {
    return `${((value || 0) * 100).toFixed(1)}%`;
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('fr-FR').format(value || 0);
  };

  const getEvolutionBadge = (current: number, previous: number) => {
    if (previous === 0) return { icon: Minus, text: 'N/A', variant: 'secondary' as const };
    const percent = ((current - previous) / previous) * 100;
    if (percent > 0) return { icon: ArrowUp, text: `+${percent.toFixed(1)}%`, variant: 'success' as const };
    if (percent < 0) return { icon: ArrowDown, text: `${percent.toFixed(1)}%`, variant: 'destructive' as const };
    return { icon: Minus, text: '0%', variant: 'secondary' as const };
  };

  const isLoading = analyticsLoading || localLoading;

  // Vérification d'accès
  if (!isManager || !hasManagerProfileId) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[60vh] space-y-4'>
        <div className='bg-red-100 p-4 rounded-full'>
          <Shield className='h-16 w-16 text-red-600' />
        </div>
        <h2 className='text-2xl font-bold text-gray-900'>Accès Réservé</h2>
        <p className='text-gray-600 text-center max-w-md'>
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          gestionnaires peuvent accéder aux analytiques.
        </p>
        <div className='flex items-center space-x-2 text-sm text-gray-500'>
          <Lock className='h-4 w-4' />
          <span>Rôle requis: MANAGER</span>
        </div>
      </div>
    );
  }

  // Loader
  if (isLoading && !managerStats) {
    return <ManagerLoader />;
  }

  // Erreur
  const displayError = localError || analyticsError;
  if (displayError) {
    return (
      <div className='space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h1 className='text-2xl font-bold text-gray-900'>Analytics Manager</h1>
            <p className='text-gray-600'>Tableau de bord de votre entreprise</p>
          </div>
          <Button variant='outline' onClick={handleRefresh} className='mt-4 sm:mt-0'>
            <RefreshCw className='h-4 w-4 mr-2' />
            Réessayer
          </Button>
        </div>

        <Alert variant='destructive'>
          <AlertTriangle className='h-4 w-4' />
          <AlertTitle>Erreur de chargement</AlertTitle>
          <AlertDescription>
            {displayError}
            <Button variant='outline' size='sm' className='mt-2' onClick={handleRefresh}>
              Réessayer
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Analytics Manager</h1>
          <p className='text-gray-600'>
            Tableau de bord et statistiques de votre entreprise
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Select
            value={selectedPeriod}
            onValueChange={(value: '7' | '30' | '90') => setSelectedPeriod(value)}
          >
            <SelectTrigger className='w-[180px]'>
              <Calendar className='h-4 w-4 mr-2' />
              <SelectValue placeholder="Période" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='7'>7 derniers jours</SelectItem>
              <SelectItem value='30'>30 derniers jours</SelectItem>
              <SelectItem value='90'>90 derniers jours</SelectItem>
            </SelectContent>
          </Select>
          <Button variant='outline' onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Cartes KPI principales */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
        <CardMetric
          title="Chiffre d'affaires"
          value={formatPrice(managerStats?.revenue?.thisMonth || 0)}
          icon={<DollarSign className='h-5 w-5' />}
          gradient
        />

        <CardMetric
          title="Commandes"
          value={formatNumber(managerStats?.orders?.total || 0)}
          icon={<ShoppingCart className='h-5 w-5' />}
          trend={{
            value: 0,
            label: `+${managerStats?.orders?.today || 0} aujourd'hui`,
            positive: true,
          }}
        />

        <CardMetric
          title="Panier moyen"
          value={formatPrice(managerStats?.orders?.averageOrderValue || 0)}
          icon={<CreditCard className='h-5 w-5' />}
        />

        <CardMetric
          title="Taux de conversion"
          value={formatPercentage(managerStats?.conversion?.cartToOrderRate || 0)}
          icon={<Percent className='h-5 w-5' />}
        />
      </div>

      {/* Deuxième ligne de KPI */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <Card className='bg-gradient-to-br from-blue-50 to-white border-blue-100'>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Commission totale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-blue-600'>
              {formatPrice(commissionsData?.totalCommission || 0)}
            </div>
            {commissionsData?.pendingCommissions !== undefined && commissionsData.pendingCommissions > 0 && (
              <p className='text-xs text-orange-500 mt-1'>
                +{formatPrice(commissionsData.pendingCommissions)} en attente
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Note moyenne
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='flex items-baseline gap-2'>
              <span className='text-2xl font-bold text-gray-900'>
                {managerStats?.satisfaction?.averageRating?.toFixed(1) || '0'}
              </span>
              <div className='flex items-center'>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= (managerStats?.satisfaction?.averageRating || 0)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className='text-xs text-gray-500 mt-1'>
              {formatNumber(managerStats?.satisfaction?.totalRatings || 0)} avis
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Produits actifs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {formatNumber(dashboardStats?.products?.active || 0)}
            </div>
            <div className='flex gap-2 mt-1'>
              {managerStats?.stock?.lowStockCount !== undefined && managerStats.stock.lowStockCount > 0 && (
                <Badge variant='warning' size='sm'>
                  {managerStats.stock.lowStockCount} stock bas
                </Badge>
              )}
              {managerStats?.stock?.criticalStockCount !== undefined && managerStats.stock.criticalStockCount > 0 && (
                <Badge variant='destructive' size='sm'>
                  {managerStats.stock.criticalStockCount} critique
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Classement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='flex items-baseline gap-2'>
              <span className='text-2xl font-bold text-gray-900'>
                #{commissionsData?.ranking?.rank || '-'}
              </span>
              <span className='text-sm text-gray-500'>
                / {commissionsData?.ranking?.totalManagers || 0}
              </span>
            </div>
            {commissionsData?.ranking?.percentile !== undefined && (
              <p className='text-xs text-gray-500 mt-1'>
                Meilleur que {commissionsData.ranking.percentile}% des managers
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Évolution des ventes */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <div>
              <CardTitle>Évolution des ventes</CardTitle>
              <CardDescription>
                Chiffre d'affaires sur les {selectedPeriod} derniers jours
              </CardDescription>
            </div>
            <Badge variant='info' className='bg-blue-100 text-blue-700'>
              {selectedPeriod} jours
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {salesReport && salesReport.length > 0 ? (
            <div className='space-y-3'>
              {salesReport.slice(-Math.min(14, salesReport.length)).map((report, index) => (
                <div
                  key={index}
                  className='flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors'
                >
                  <div>
                    <p className='font-medium text-gray-900'>
                      {new Date(report.date).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </p>
                    <p className='text-xs text-gray-500'>
                      {report.orders} commande{report.orders !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-gray-900'>
                      {formatPrice(report.revenue)}
                    </p>
                    <p className='text-xs text-gray-500'>
                      {formatPrice(report.averageOrderValue)} / commande
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-12'>
              <BarChart3 className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucune donnée de vente disponible pour cette période</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top produits */}
      <Card>
        <CardHeader>
          <CardTitle>Top produits</CardTitle>
          <CardDescription>Produits les plus vendus de votre catalogue</CardDescription>
        </CardHeader>
        <CardContent>
          {(managerStats?.topProducts && managerStats.topProducts.length > 0) ? (
            <div className='space-y-3'>
              {managerStats.topProducts.slice(0, 5).map((product, index) => (
                <div
                  key={product.id || index}
                  className='flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors'
                >
                  <div className='flex items-center space-x-4'>
                    <div className='w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold shadow-sm'>
                      {index + 1}
                    </div>
                    <div>
                      <p className='font-medium text-gray-900'>{product.name}</p>
                      <p className='text-xs text-gray-500'>
                        {product.totalSold} vendu{product.totalSold !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-gray-900'>
                      {formatPrice(product.revenue)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : topProducts && topProducts.length > 0 ? (
            <div className='space-y-3'>
              {topProducts.slice(0, 5).map((product, index) => (
                <div
                  key={product.id || index}
                  className='flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors'
                >
                  <div className='flex items-center space-x-4'>
                    <div className='w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold shadow-sm'>
                      {index + 1}
                    </div>
                    <div>
                      <p className='font-medium text-gray-900'>{product.name}</p>
                      <p className='text-xs text-gray-500'>
                        {product.totalSold} vendu{product.totalSold !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-gray-900'>
                      {formatPrice(product.totalSold * (product.averageRating ? 0 : 0))}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-12'>
              <Package className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun produit vendu pour le moment</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Métriques de conversion et satisfaction */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        <Card>
          <CardHeader>
            <CardTitle>Entonnoir de conversion</CardTitle>
            <CardDescription>Du panier à la commande</CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='flex justify-between items-center'>
              <div className='flex items-center gap-2'>
                <ShoppingCart className='h-5 w-5 text-gray-400' />
                <span className='text-sm text-gray-600'>Paniers</span>
              </div>
              <span className='font-semibold text-gray-900'>
                {formatNumber(managerStats?.conversion?.totalCarts || 0)}
              </span>
            </div>
            <div className='relative'>
              <div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
                <div
                  className='h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500'
                  style={{
                    width: `${Math.min(100, (managerStats?.conversion?.cartToOrderRate || 0) * 100)}%`,
                  }}
                />
              </div>
              <div className='flex justify-between mt-2'>
                <span className='text-xs text-gray-500'>Panier</span>
                <span className='text-xs text-gray-500'>Commande</span>
              </div>
            </div>
            <div className='flex justify-between items-center'>
              <div className='flex items-center gap-2'>
                <CheckCircle2 className='h-5 w-5 text-green-500' />
                <span className='text-sm text-gray-600'>Commandes</span>
              </div>
              <span className='font-semibold text-gray-900'>
                {formatNumber(managerStats?.conversion?.totalOrders || 0)}
              </span>
            </div>
            <div className='pt-2 border-t border-gray-100'>
              <div className='flex justify-between items-center'>
                <span className='text-sm font-medium text-gray-700'>Taux de conversion</span>
                <Badge variant={managerStats?.conversion?.cartToOrderRate && managerStats.conversion.cartToOrderRate > 0.05 ? 'success' : 'secondary'}>
                  {formatPercentage(managerStats?.conversion?.cartToOrderRate || 0)}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Satisfaction client</CardTitle>
            <CardDescription>Avis et notations</CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Star className='h-5 w-5 fill-yellow-400 text-yellow-400' />
                <span className='text-sm text-gray-600'>Note moyenne</span>
              </div>
              <div className='flex items-center gap-2'>
                <span className='text-2xl font-bold text-gray-900'>
                  {managerStats?.satisfaction?.averageRating?.toFixed(1) || '0'}
                </span>
                <span className='text-gray-400'>/ 5</span>
              </div>
            </div>

            <div className='space-y-2'>
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = managerStats?.satisfaction?.ratingDistribution?.[rating] || 0;
                const total = managerStats?.satisfaction?.totalRatings || 1;
                const percentage = (count / total) * 100;
                return (
                  <div key={rating} className='flex items-center gap-2'>
                    <span className='text-xs text-gray-500 w-6'>{rating}★</span>
                    <div className='flex-1 h-2 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className='h-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full'
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className='text-xs text-gray-500 w-10'>{formatNumber(count)}</span>
                  </div>
                );
              })}
            </div>

            <div className='pt-2 border-t border-gray-100 flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Users className='h-4 w-4 text-gray-400' />
                <span className='text-xs text-gray-500'>Total avis</span>
              </div>
              <span className='text-sm font-medium text-gray-700'>
                {formatNumber(managerStats?.satisfaction?.totalRatings || 0)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}