'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Heart, LogOut } from 'lucide-react';
import { AlertTriangle } from 'lucide-react';
import { AddressSection } from '@/components/profile/AddressSection';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { authService } from '@/services/auth.service';
import { toast } from 'sonner';

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout, updateUser, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push('/auth/connexion');
    }
  }, [user, router]);

const handleProfileUpdate = async (data: {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  oldPassword?: string;
}) => {
  setIsLoading(true);
  setError(null);
  
  try {
    // 1. Mise à jour des informations de base
    const updateData: {
      firstName?: string;
      lastName?: string;
      phone?: string;
    } = {};
    
    if (data.firstName && data.firstName !== user?.firstName) {
      updateData.firstName = data.firstName;
    }
    if (data.lastName && data.lastName !== user?.lastName) {
      updateData.lastName = data.lastName;
    }
    if (data.phone && data.phone !== user?.phone) {
      updateData.phone = data.phone;
    }
    
    if (Object.keys(updateData).length > 0) {
      const updatedUser = await authService.updateProfile(updateData);
      updateUser(updatedUser);
    }
    
    // 2. Changement de mot de passe si demandé
    // Le backend attend seulement old_password et new_password
    if (data.password && data.oldPassword) {
      await authService.changePassword({
        old_password: data.oldPassword,
        new_password: data.password,
        // confirmNewPassword est utilisé SEULEMENT par Zod côté frontend
        // pour valider que les deux mots de passe correspondent
      });
      toast.success('Mot de passe mis à jour avec succès');
    }
    
    toast.success('Profil mis à jour avec succès');
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la mise à jour';
    setError(errorMessage);
    toast.error(errorMessage);
  } finally {
    setIsLoading(false);
  }
};
  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  if (!user) {
    return null;
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-2xl font-bold text-gray-900'>Mon profil</h1>
          <p className='text-sm text-gray-500'>
            Gérez vos informations personnelles
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant='destructive' className='mb-6'>
            <AlertTriangle className='h-4 w-4' />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Quick Actions */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-4 mb-8'>
          <Button
            variant='outline'
            className='h-auto py-4 flex-col gap-2'
            onClick={() => router.push('/orders')}
          >
            <ShoppingBag className='h-5 w-5' />
            <span className='text-sm'>Mes commandes</span>
          </Button>
          <Button
            variant='outline'
            className='h-auto py-4 flex-col gap-2'
            onClick={() => router.push('/favorites')}
          >
            <Heart className='h-5 w-5' />
            <span className='text-sm'>Mes favoris</span>
          </Button>
          <Button
            variant='outline'
            className='h-auto py-4 flex-col gap-2 text-red-600 border-red-200 hover:bg-red-50'
            onClick={handleLogout}
          >
            <LogOut className='h-5 w-5' />
            <span className='text-sm'>Déconnexion</span>
          </Button>
        </div>

        {/* Profile Form */}
        <div className='mb-8'>
          <ProfileForm
            user={user}
            onUpdate={handleProfileUpdate}
            loading={isLoading || authLoading}
          />
        </div>

        {/* Address Section */}
        <AddressSection />
      </div>
    </div>
  );
}