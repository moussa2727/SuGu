'use client';

import { useState, useEffect } from 'react';
import {
  Building,
  Globe,
  Mail,
  Phone,
  MapPin,
  Upload,
  Save,
  CheckCircle,
  AlertCircle,
  Settings,
  TrendingUp,
  Package,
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
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import { useCompany } from '@/src/hooks/useCompany';
import { AlertFrequency } from '@/src/types/company.types';

export default function ManagerCompaniesPage() {
  const {
    myCompany,
    stats,
    stockAlertConfig,
    isLoading,
    isManager,
    fetchMyCompany,
    updateCompany,
    getMyStats,
    uploadLogo,
    getStockAlertConfig,
    updateStockAlertConfig,
  } = useCompany();

  const [isEditing, setIsEditing] = useState(false);
  const [isEditingAlerts, setIsEditingAlerts] = useState(false);
  const [formData, setFormData] = useState({
    companyName: '',
    description: '',
    address: '',
    city: '',
    country: '',
    website: '',
    siret: '',
  });
  const [alertData, setAlertData] = useState({
    defaultThreshold: 10,
    enableAlerts: true,
    alertFrequency: AlertFrequency.DAILY,
    notifyEmails: '',
  });

  // Fetch company data on mount
  useEffect(() => {
    if (isManager) {
      fetchMyCompany();
      getMyStats();
      getStockAlertConfig();
    }
  }, [isManager, fetchMyCompany, getMyStats, getStockAlertConfig]);

  // Initialize form when company data loads
  useEffect(() => {
    if (myCompany) {
      setFormData({
        companyName: myCompany.companyName || '',
        description: myCompany.description || '',
        address: myCompany.address || '',
        city: myCompany.city || '',
        country: myCompany.country || '',
        website: myCompany.website || '',
        siret: myCompany.siret || '',
      });
    }
  }, [myCompany]);

  // Initialize alert data when config loads
  useEffect(() => {
    if (stockAlertConfig) {
      setAlertData({
        defaultThreshold: stockAlertConfig.defaultThreshold,
        enableAlerts: stockAlertConfig.enableAlerts,
        alertFrequency: stockAlertConfig.alertFrequency || AlertFrequency.DAILY,
        notifyEmails: stockAlertConfig.notifyEmails.join(', '),
      });
    }
  }, [stockAlertConfig]);

  const handleSave = async () => {
    if (!myCompany) return;

    const result = await updateCompany(myCompany.id, formData);
    if (result.data) {
      setIsEditing(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!myCompany || !e.target.files?.[0]) return;

    const file = e.target.files[0];
    await uploadLogo(myCompany.id, file);
  };

  const handleSaveAlerts = async () => {
    const result = await updateStockAlertConfig({
      ...alertData,
      notifyEmails: alertData.notifyEmails
        .split(',')
        .map(e => e.trim())
        .filter(Boolean),
    });
    if (result.data) {
      setIsEditingAlerts(false);
    }
  };

  // Show loader while fetching
  if (isLoading && !myCompany) {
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
          gestionnaires peuvent gérer les informations de l'entreprise.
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
          <h1 className='text-2xl font-bold text-gray-900'>Mon Entreprise</h1>
          <p className='text-gray-600'>
            Gérez les informations de votre entreprise
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={() => setIsEditing(!isEditing)}>
            <Settings className='h-4 w-4 mr-2' />
            {isEditing ? 'Annuler' : 'Modifier'}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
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
              <p className='text-sm text-gray-600'>Catalogue</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Produits Actifs
              </CardTitle>
              <CheckCircle className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.activeProducts}
              </div>
              <p className='text-sm text-gray-600'>En vente</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Stock Faible
              </CardTitle>
              <AlertCircle className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {stats.lowStockProducts}
              </div>
              <p className='text-sm text-gray-600'>Attention</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-gray-600'>
                Valeur Stock
              </CardTitle>
              <TrendingUp className='h-4 w-4 text-gray-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-gray-900'>
                {new Intl.NumberFormat('fr-FR', {
                  style: 'currency',
                  currency: 'EUR',
                }).format(stats.totalValueHT)}
              </div>
              <p className='text-sm text-gray-600'>HT</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Company Information */}
      <Card>
        <CardHeader>
          <CardTitle>Informations de l'Entreprise</CardTitle>
          <CardDescription>
            {myCompany?.isVerified ? (
              <span className='flex items-center text-green-600'>
                <CheckCircle className='h-4 w-4 mr-2' />
                Entreprise vérifiée
              </span>
            ) : (
              <span className='flex items-center text-yellow-600'>
                <AlertCircle className='h-4 w-4 mr-2' />
                En attente de vérification
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          {/* Logo Upload */}
          <div className='flex items-center space-x-4'>
            <div className='w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center'>
              {myCompany?.logoUrl ? (
                <img
                  src={myCompany.logoUrl}
                  alt='Logo'
                  className='w-full h-full object-cover rounded-lg'
                />
              ) : (
                <Building className='h-8 w-8 text-gray-400' />
              )}
            </div>
            <div>
              <input
                type='file'
                id='logo'
                accept='image/*'
                onChange={handleLogoUpload}
                className='hidden'
              />
              <label htmlFor='logo'>
                <Button variant='outline' size='sm' asChild>
                  <span>
                    <Upload className='h-4 w-4 mr-2' />
                    Changer le logo
                  </span>
                </Button>
              </label>
              <p className='text-sm text-gray-600 mt-1'>
                JPG, PNG ou GIF. Max 2MB
              </p>
            </div>
          </div>

          {/* Form Fields */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label htmlFor='companyName'>Nom de l'entreprise</Label>
              <Input
                id='companyName'
                value={formData.companyName}
                onChange={e =>
                  setFormData({ ...formData, companyName: e.target.value })
                }
                disabled={!isEditing}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='siret'>SIRET</Label>
              <Input
                id='siret'
                value={formData.siret}
                onChange={e =>
                  setFormData({ ...formData, siret: e.target.value })
                }
                disabled={!isEditing}
              />
            </div>
            <div className='space-y-2 md:col-span-2'>
              <Label htmlFor='description'>Description</Label>
              <Textarea
                id='description'
                value={formData.description}
                onChange={e =>
                  setFormData({ ...formData, description: e.target.value })
                }
                disabled={!isEditing}
                rows={3}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='address'>Adresse</Label>
              <Input
                id='address'
                value={formData.address}
                onChange={e =>
                  setFormData({ ...formData, address: e.target.value })
                }
                disabled={!isEditing}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='city'>Ville</Label>
              <Input
                id='city'
                value={formData.city}
                onChange={e =>
                  setFormData({ ...formData, city: e.target.value })
                }
                disabled={!isEditing}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='country'>Pays</Label>
              <Input
                id='country'
                value={formData.country}
                onChange={e =>
                  setFormData({ ...formData, country: e.target.value })
                }
                disabled={!isEditing}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='website'>Site Web</Label>
              <Input
                id='website'
                value={formData.website}
                onChange={e =>
                  setFormData({ ...formData, website: e.target.value })
                }
                disabled={!isEditing}
              />
            </div>
          </div>

          {isEditing && (
            <div className='flex justify-end'>
              <Button onClick={handleSave}>
                <Save className='h-4 w-4 mr-2' />
                Enregistrer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stock Alert Configuration */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <div>
              <CardTitle>Configuration des Alertes Stock</CardTitle>
              <CardDescription>
                Configurez les notifications pour les stocks faibles
              </CardDescription>
            </div>
            <Button
              variant='outline'
              onClick={() => setIsEditingAlerts(!isEditingAlerts)}
            >
              <Settings className='h-4 w-4 mr-2' />
              {isEditingAlerts ? 'Annuler' : 'Modifier'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label htmlFor='threshold'>Seuil d'alerte</Label>
              <Input
                id='threshold'
                type='number'
                value={alertData.defaultThreshold}
                onChange={e =>
                  setAlertData({
                    ...alertData,
                    defaultThreshold: parseInt(e.target.value),
                  })
                }
                disabled={!isEditingAlerts}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='frequency'>Fréquence</Label>
              <select
                id='frequency'
                value={alertData.alertFrequency}
                onChange={e =>
                  setAlertData({
                    ...alertData,
                    alertFrequency: e.target.value as AlertFrequency,
                  })
                }
                disabled={!isEditingAlerts}
                className='w-full p-2 border rounded-md'
              >
                <option value={AlertFrequency.IMMEDIATE}>Immédiat</option>
                <option value={AlertFrequency.HOURLY}>Heure</option>
                <option value={AlertFrequency.DAILY}>Journalier</option>
                <option value={AlertFrequency.WEEKLY}>Hebdomadaire</option>
              </select>
            </div>
            <div className='space-y-2 md:col-span-2'>
              <Label htmlFor='emails'>Emails de notification</Label>
              <Input
                id='emails'
                value={alertData.notifyEmails}
                onChange={e =>
                  setAlertData({ ...alertData, notifyEmails: e.target.value })
                }
                disabled={!isEditingAlerts}
                placeholder='email1@example.com, email2@example.com'
              />
            </div>
          </div>

          {isEditingAlerts && (
            <div className='flex justify-end'>
              <Button onClick={handleSaveAlerts}>
                <Save className='h-4 w-4 mr-2' />
                Enregistrer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
