'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { AlertCircle } from 'lucide-react';
import { CompanyForm } from '@/src/components/company/CompanyForm';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { useCompany } from '@/src/hooks/useCompany';
import { useAuthStoreHook } from '@/src/stores/authStore';

export default function CompanyPage() {
  const router = useRouter();
  const { user } = useAuthStoreHook();
  const { fetchMyCompany, createCompany, isLoading, error, clearError } =
    useCompany();

  const [company, setCompany] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/auth/connexion');
      return;
    }

    if (user.role !== 'MANAGER') {
      router.push('/');
      return;
    }

    const fetchCompanyData = async () => {
      const companyRes = await fetchMyCompany();
      if (companyRes.data) {
        setCompany(companyRes.data);
      }
    };

    fetchCompanyData();
  }, [user, router, fetchMyCompany]);

  const handleCreateCompany = async (data: any) => {
    setIsSubmitting(true);
    clearError();

    const result = await createCompany(data);

    setIsSubmitting(false);

    if (result.error) {
      console.error('Error creating company:', result.error);
      alert(result.error);
    } else {
      setCompany(result.data);
    }
  };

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
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-2xl font-bold text-gray-900'>Ma société</h1>
          <p className='text-sm text-gray-500'>
            Gérez les informations de votre entreprise
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant='destructive' className='mb-6'>
            <AlertCircle className='h-4 w-4' />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* No Company - Create Form */}
        {!company && !isLoading ? (
          <CompanyForm onSubmit={handleCreateCompany} loading={isSubmitting} />
        ) : isLoading && !company ? (
          <div className='animate-pulse space-y-4'>
            <div className='h-64 bg-gray-200 rounded-xl' />
          </div>
        ) : (
          <div className='text-center py-16'>
            <Building2 className='h-16 w-16 mx-auto text-gray-300 mb-4' />
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>
              Société déjà créée
            </h2>
            <p className='text-gray-500 mb-4'>
              Votre société {company.companyName} est déjà enregistrée.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
