'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation'; // Ajoutez usePathname
import { Building2, AlertCircle } from 'lucide-react';
import { CompanyForm } from '@/components/company/CompanyForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useCompany } from '@/hooks/useCompany';
import { useAuth } from '@/hooks/useAuth';

export default function CompanyPage() {
  const router = useRouter();
  const pathname = usePathname(); // Pour debug
  const { user, isLoading: authLoading } = useAuth();
  const { 
    myCompany, 
    createMyCompany,
    isLoading: companyLoading, 
    error, 
    clearError,
    fetchMyCompany // Ajoutez cette méthode
  } = useCompany();

  const [company, setCompany] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Debug : log pour voir ce qui se passe
    console.log('User role:', user?.role);
    console.log('Current path:', pathname);
    
    if (!authLoading && !user) {
      router.push('/auth/connexion');
      return;
    }

    if (!authLoading && user && user.role !== 'MANAGER') {
      // Seul cas où on redirige hors de /company
      router.push('/');
      return;
    }

    // Si c'est un manager, on charge sa société
    if (user?.role === 'MANAGER' && !checked) {
      const loadCompany = async () => {
        const companyData = await fetchMyCompany();
        if (companyData) {
          setCompany(companyData);
        }
        setChecked(true);
      };
      loadCompany();
    }
  }, [user, authLoading, router, pathname, fetchMyCompany, checked]);

  const handleCreateCompany = async (data: any) => {
    setIsSubmitting(true);
    clearError();

    const result = await createMyCompany(data);

    setIsSubmitting(false);

    if (result) {
      setCompany(result);
      // Optionnel : rediriger si vous voulez
      // router.push('/manager/analytics');
    }
  };

  // Attendre le chargement de l'auth
  if (authLoading || !checked) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='animate-pulse'>Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (user.role !== 'MANAGER') {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <h1 className='text-xl font-semibold text-gray-900 mb-2'>
            Accès non autorisé
          </h1>
          <p className='text-gray-500 mb-4'>
            Cette page est réservée aux gestionnaires.
          </p>
          <Button onClick={() => router.push('/')}>Retour à l'accueil</Button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='mb-8'>
          <h1 className='text-2xl font-bold text-gray-900'>Ma société</h1>
          <p className='text-sm text-gray-500'>
            Gérez les informations de votre entreprise
          </p>
        </div>

        {error && (
          <Alert variant='destructive' className='mb-6'>
            <AlertCircle className='h-4 w-4' />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!company && !companyLoading && (
          <CompanyForm onSubmit={handleCreateCompany} loading={isSubmitting} />
        )}
        
        {companyLoading && !company && (
          <div className='animate-pulse space-y-4'>
            <div className='h-64 bg-gray-200 rounded-xl' />
          </div>
        )}

        {company && (
          <div className='text-center py-16'>
            <Building2 className='h-16 w-16 mx-auto text-gray-300 mb-4' />
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>
              Société déjà créée
            </h2>
            <p className='text-gray-500 mb-4'>
              Votre société {company.companyName} est déjà enregistrée.
            </p>
            <Button onClick={() => router.push('/manager/analytics')}>
              Accéder au tableau de bord
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}