'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Heart, LogOut } from 'lucide-react';
import { AlertTriangle } from 'lucide-react';
import { AddressSection } from '@/src/components/profile/AddressSection';
import { ProfileForm } from '@/src/components/profile/ProfileForm';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { useProfileAsUser } from '@/src/hooks/useProfile';
import { useAuthStoreHook } from '@/src/stores/authStore';

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuthStoreHook();
  const { updateProfile, isLoading, error } = useProfileAsUser();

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
  }) => {
    const result = await updateProfile(data);
    if (result.error) {
      console.error('Error updating profile:', result.error);
    } else {
      alert('Profil mis à jour avec succès');
    }
  };

  const handleLogout = () => {
    logout();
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
            loading={isLoading}
          />
        </div>

        {/* Address Section */}
        <AddressSection />
      </div>
    </div>
  );
}
