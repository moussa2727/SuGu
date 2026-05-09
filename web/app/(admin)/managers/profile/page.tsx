'use client';

import { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  Save,
  Lock,
  Shield,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { AdministratorsLoader } from '@/components/shared/admin/admin-loader';
import { Button } from '@/components/ui/button';
import type { ZodIssue } from 'zod';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/hooks/useAuth';
import { updateProfileSchema } from '@/validators/user.validator';

export default function ManagerProfilePage() {
  const { user, isAuthenticated, updateUser } = useAuth();
  const { updateAdminProfile, isLoading } = useUsers();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const handleSave = async () => {
    // Validation avec Zod
    const result = updateProfileSchema.safeParse(formData);

    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue: ZodIssue) => {
        const path = issue.path[0] as string;
        newErrors[path] = issue.message;
      });
      setErrors(newErrors);
      return;
    }

    const resultData = await updateAdminProfile(formData);
    if (resultData) {
      // Mettre à jour le store auth
      if (updateUser && resultData) {
        updateUser({
          ...user!,
          firstName: resultData.firstName,
          lastName: resultData.lastName,
          phone: resultData.phone,
        });
      }
      setIsEditing(false);
      setErrors({});
    }
  };

  if (!user) {
    return <AdministratorsLoader />;
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Mon Profil</h1>
          <p className='text-gray-600'>Gérez vos informations personnelles</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? 'Annuler' : 'Modifier'}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations Personnelles</CardTitle>
          <CardDescription>
            Rôle: <span className="font-medium text-indigo-600">MANAGER</span>
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label htmlFor='firstName'>Prénom</Label>
              <Input
                id='firstName'
                value={formData.firstName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData({ ...formData, firstName: e.target.value })
                }
                disabled={!isEditing}
              />
              {errors.firstName && (
                <p className='text-sm text-red-500'>{errors.firstName}</p>
              )}
            </div>
            <div className='space-y-2'>
              <Label htmlFor='lastName'>Nom</Label>
              <Input
                id='lastName'
                value={formData.lastName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
                disabled={!isEditing}
              />
              {errors.lastName && (
                <p className='text-sm text-red-500'>{errors.lastName}</p>
              )}
            </div>
            <div className='space-y-2 md:col-span-2'>
              <Label htmlFor='email'>Email</Label>
              <div className='relative'>
                <Mail className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  id='email'
                  type="email"
                  value={formData.email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  disabled={true} // Email non modifiable
                  className='pl-10 bg-gray-50'
                />
              </div>
              <p className='text-xs text-gray-500'>L'email ne peut pas être modifié</p>
              {errors.email && (
                <p className='text-sm text-red-500'>{errors.email}</p>
              )}
            </div>
            <div className='space-y-2 md:col-span-2'>
              <Label htmlFor='phone'>Téléphone</Label>
              <div className='relative'>
                <Phone className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  id='phone'
                  value={formData.phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  disabled={!isEditing}
                  className='pl-10'
                />
              </div>
              {errors.phone && (
                <p className='text-sm text-red-500'>{errors.phone}</p>
              )}
            </div>
          </div>

          {isEditing && (
            <div className='flex justify-end'>
              <Button onClick={handleSave} disabled={isLoading}>
                <Save className='h-4 w-4 mr-2' />
                Enregistrer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sécurité</CardTitle>
          <CardDescription>
            Gérez votre mot de passe et les paramètres de sécurité
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex items-center space-x-4'>
            <div className='p-3 bg-blue-100 rounded-lg'>
              <Lock className='h-6 w-6 text-blue-600' />
            </div>
            <div className='flex-1'>
              <p className='font-medium text-gray-900'>Mot de passe</p>
              <p className='text-sm text-gray-600'>
                Dernière connexion:{' '}
                {user.lastLogin
                  ? new Date(user.lastLogin).toLocaleDateString('fr-FR')
                  : 'Jamais'}
              </p>
            </div>
            <Button 
              variant='outline'
              onClick={() => {
                // Rediriger vers la page de changement de mot de passe
                window.location.href = '/managers/profile/change-password';
              }}
            >
              <Shield className='h-4 w-4 mr-2' />
              Changer le mot de passe
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Statut du compte */}
      <Card>
        <CardHeader>
          <CardTitle>Statut du Compte</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900">Statut actuel</p>
              <p className="text-sm text-gray-600">
                {user.isActive ? (
                  <span className="flex items-center text-green-600 mt-1">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Compte actif
                  </span>
                ) : (
                  <span className="flex items-center text-red-600 mt-1">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Compte inactif
                  </span>
                )}
              </p>
            </div>
            {user.isTemporarilyLoggedOut && user.logoutUntil && (
              <div className="text-right">
                <p className="text-sm text-amber-600">
                  Compte suspendu jusqu'au {
                    new Date(user.logoutUntil).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })
                  }
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}