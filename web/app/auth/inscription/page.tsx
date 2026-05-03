'use client';

import { useRouter } from 'next/navigation';
import { RegisterForm } from '@/src/components/auth/RegisterForm';

export default function Inscription() {
  const router = useRouter();

  const handleSuccess = () => {
    // Redirection après inscription réussie
    router.push('/auth/connexion');
  };

  const handleError = (error: string) => {
    console.error("Erreur d'inscription:", error);
  };

  return <RegisterForm onSuccess={handleSuccess} onError={handleError} />;
}
