'use client';

import { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useAnalytics } from '@/src/hooks/useAnalytics';
import {
  ManagerDashboardStats,
  RevenueCalculation,
} from '@/src/types/analytics.types';

export default function ManagerAnalyticsPage() {
  const {
    dashboard,
    salesReport,
    topProducts,
    isLoading,
    isManager,
    canViewAnalytics,
    getSalesReport,
    getTopProducts,
    getManagerDashboard,
    getRevenueCalculation,
    exportManagerData,
    refreshAll,
  } = useAnalytics();

  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '30' | '90'>('30');
  const [managerDashboardData, setManagerDashboardData] =
    useState<ManagerDashboardStats | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueCalculation | null>(
    null
  );
  const [selectedManagerId, setSelectedManagerId] = useState<string | null>(
    null
  );

  // Fetch analytics on mount
  useEffect(() => {
    if (isManager && canViewAnalytics) {
      refreshAll();
    }
  }, [isManager, canViewAnalytics]);

  // Fetch manager-specific data when manager ID is available
  useEffect(() => {
    if (isManager && selectedManagerId) {
      fetchManagerData(selectedManagerId);
    }
  }, [isManager, selectedManagerId, selectedPeriod]);

  const fetchManagerData = async (managerId: string) => {
    try {
      const fromDate = new Date(
        Date.now() - parseInt(selectedPeriod) * 24 * 60 * 60 * 1000
      ).toISOString();
      const toDate = new Date().toISOString();

      const [dashboardResult, revenueResult] = await Promise.all([
        getManagerDashboard(managerId, { from: fromDate, to: toDate }),
        getRevenueCalculation(managerId, { from: fromDate, to: toDate }),
      ]);

      if (dashboardResult.data) {
        setManagerDashboardData(dashboardResult.data);
      }
      if (revenueResult.data) {
        setRevenueData(revenueResult.data);
      }
    } catch (error) {
      console.error('Error fetching manager data:', error);
    }
  };

  const handleExport = async (format: 'PDF' | 'CSV') => {
    if (!selectedManagerId) return;
    const result = await exportManagerData({
      managerId: selectedManagerId,
      format,
      from: new Date(
        Date.now() - parseInt(selectedPeriod) * 24 * 60 * 60 * 1000
      ).toISOString(),
      to: new Date().toISOString(),
    });
    if (result.data) {
      console.log('Export job started:', result.data.jobId);
    }
  };

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`;
  };

  // Show loader while fetching
  if (isLoading && !dashboard) {
    return <AdministratorsLoader />;
  }

  // Accès réservé aux gestionnaires et administrateurs
  if (!isManager) {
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

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Analytics</h1>
          <p className='text-gray-600'>
            Tableau de bord et statistiques de votre entreprise
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Select
            value={selectedPeriod}
            onValueChange={(value: any) => setSelectedPeriod(value)}
          >
            <SelectTrigger className='w-45'>
              <Calendar className='h-4 w-4 mr-2' />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='7'>7 derniers jours</SelectItem>
              <SelectItem value='30'>30 derniers jours</SelectItem>
              <SelectItem value='90'>90 derniers jours</SelectItem>
            </SelectContent>
          </Select>
          <Button variant='outline' onClick={refreshAll}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Dashboard Stats */}
      {dashboard && (
        <>
          {/* Users Stats */}
          <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Utilisateurs
                </CardTitle>
                <Users className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {dashboard.users.total}
                </div>
                <p className='text-sm text-gray-600'>Total utilisateurs</p>
                <div className='mt-2 space-y-1'>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Actifs</span>
                    <span className='font-medium'>
                      {dashboard.users.active}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Nouveaux ce mois</span>
                    <span className='font-medium text-green-600'>
                      +{dashboard.users.newThisMonth}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Taux rétention</span>
                    <span className='font-medium'>
                      {formatPercentage(dashboard.users.retentionRate)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Commandes
                </CardTitle>
                <ShoppingCart className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {dashboard.orders.total}
                </div>
                <p className='text-sm text-gray-600'>Total commandes</p>
                <div className='mt-2 space-y-1'>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Aujourd'hui</span>
                    <span className='font-medium'>
                      {dashboard.orders.today}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Ce mois</span>
                    <span className='font-medium'>
                      {dashboard.orders.thisMonth}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Panier moyen</span>
                    <span className='font-medium'>
                      {formatPrice(dashboard.orders.averageOrderValue)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Produits
                </CardTitle>
                <Package className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {dashboard.products.total}
                </div>
                <p className='text-sm text-gray-600'>Total produits</p>
                <div className='mt-2 space-y-1'>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Actifs</span>
                    <span className='font-medium text-green-600'>
                      {dashboard.products.active}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Stock faible</span>
                    <span className='font-medium text-yellow-600'>
                      {dashboard.products.lowStock}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Rupture</span>
                    <span className='font-medium text-red-600'>
                      {dashboard.products.outOfStock}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Revenue & Conversion */}
          <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Chiffre d'affaires
                </CardTitle>
                <DollarSign className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {formatPrice(dashboard.revenue.thisMonth)}
                </div>
                <p className='text-sm text-gray-600'>Ce mois</p>
                <div className='mt-2 flex items-center space-x-1'>
                  {dashboard.revenue.growthRate >= 0 ? (
                    <TrendingUp className='h-3 w-3 text-green-500' />
                  ) : (
                    <TrendingUp className='h-3 w-3 text-red-500 rotate-180' />
                  )}
                  <span
                    className={`text-xs font-medium ${dashboard.revenue.growthRate >= 0 ? 'text-green-600' : 'text-red-600'}`}
                  >
                    {formatPercentage(dashboard.revenue.growthRate)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Paniers
                </CardTitle>
                <ShoppingCart className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {dashboard.carts.total}
                </div>
                <p className='text-sm text-gray-600'>Total paniers</p>
                <div className='mt-2 space-y-1'>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Abandonnés</span>
                    <span className='font-medium text-yellow-600'>
                      {dashboard.carts.abandoned}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Conversion</span>
                    <span className='font-medium'>
                      {formatPercentage(dashboard.carts.conversionRate)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Notifications
                </CardTitle>
                <BarChart3 className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {dashboard.notifications.total}
                </div>
                <p className='text-sm text-gray-600'>Total notifications</p>
                <div className='mt-2 space-y-1'>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Envoyées</span>
                    <span className='font-medium text-green-600'>
                      {dashboard.notifications.sent}
                    </span>
                  </div>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>En attente</span>
                    <span className='font-medium text-yellow-600'>
                      {dashboard.notifications.pending}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-gray-600'>
                  Conversion
                </CardTitle>
                <TrendingUp className='h-4 w-4 text-gray-400' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold text-gray-900'>
                  {formatPercentage(dashboard.orders.conversionRate)}
                </div>
                <p className='text-sm text-gray-600'>Taux conversion</p>
                <div className='mt-2 space-y-1'>
                  <div className='flex justify-between text-xs'>
                    <span className='text-gray-500'>Taux login</span>
                    <span className='font-medium'>
                      {formatPercentage(dashboard.users.loginRate)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Sales Report */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <div>
              <CardTitle>Rapport de Ventes</CardTitle>
              <CardDescription>
                Évolution des ventes sur la période sélectionnée
              </CardDescription>
            </div>
            <Button
              variant='outline'
              onClick={() => getSalesReport({ days: parseInt(selectedPeriod) })}
            >
              <RefreshCw className='h-4 w-4 mr-2' />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {salesReport && salesReport.length > 0 ? (
            <div className='space-y-4'>
              {salesReport.map((report, index) => (
                <div
                  key={index}
                  className='flex items-center justify-between p-4 bg-gray-50 rounded-lg'
                >
                  <div>
                    <p className='font-medium text-gray-900'>{report.date}</p>
                    <p className='text-sm text-gray-600'>
                      {report.orders} commandes
                    </p>
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-gray-900'>
                      {formatPrice(report.revenue)}
                    </p>
                    <p className='text-sm text-gray-600'>
                      {formatPrice(report.averageOrderValue)} / commande
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <BarChart3 className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucune donnée de vente disponible</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Products */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <div>
              <CardTitle>Top Produits</CardTitle>
              <CardDescription>Produits les plus vendus</CardDescription>
            </div>
            <Button
              variant='outline'
              onClick={() => getTopProducts({ limit: 10 })}
            >
              <RefreshCw className='h-4 w-4 mr-2' />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {topProducts && topProducts.length > 0 ? (
            <div className='space-y-4'>
              {topProducts.map((product, index) => (
                <div
                  key={index}
                  className='flex items-center justify-between p-4 bg-gray-50 rounded-lg'
                >
                  <div className='flex items-center space-x-4'>
                    <div className='w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold'>
                      {index + 1}
                    </div>
                    <div>
                      <p className='font-medium text-gray-900'>
                        {product.name}
                      </p>
                      <p className='text-sm text-gray-500'>
                        {product.companyName || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className='text-right'>
                    <div className='font-medium text-gray-900'>
                      {product.totalSold} vendus
                    </div>
                    <div className='flex items-center space-x-1 text-xs text-gray-500'>
                      <BarChart3 className='h-3 w-3 text-yellow-500' />
                      <span>{product.averageRating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <Package className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun produit disponible</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
