'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { resetPasswordSchema, type ResetPasswordFormData } from '@/validators/auth.validator';
import type { z } from 'zod';

interface ResetPasswordFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function ResetPasswordForm({
  onSuccess,
  onError,
}: ResetPasswordFormProps) {
  const { resetPassword, isLoading, error, clearError } = useAuth();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [formData, setFormData] = useState<ResetPasswordFormData>({
    token,
    new_password: '',
    confirmNewPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (field: keyof ResetPasswordFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (error) {
      clearError();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validation = resetPasswordSchema.safeParse(formData);

      if (!validation.success) {
        const errors: Record<string, string> = {};
        validation.error.issues.forEach((issue: z.ZodIssue) => {
          const pathKey = issue.path[0]?.toString() || 'new_password';
          errors[pathKey] = issue.message;
        });
        setFieldErrors(errors);
        return;
      }

      const result = await resetPassword({
        token: validation.data.token,
        new_password: validation.data.new_password,
      });

      if (result.error) {
        onError?.(result.error);
        return;
      }

      setIsSuccess(true);
      onSuccess?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la réinitialisation';
      onError?.(errorMessage);
    }
  };

  if (!token) {
    return (
      <Card className='w-full shadow-xl'>
        <CardContent className='pt-6'>
          <div className='text-center'>
            <div className='mb-4'>
              <div className='w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto'>
                <AlertCircle className='w-8 h-8 text-red-600' />
              </div>
            </div>
            <h2 className='text-2xl font-bold text-gray-900 mb-2'>
              Lien invalide
            </h2>
            <p className='text-gray-600 mb-6'>
              Ce lien de réinitialisation est invalide ou a expiré.
            </p>
            <Button asChild className='w-full'>
              <Link href='/auth/mot-de-passe-oublie'>
                Demander un nouveau lien
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isSuccess) {
    return (
      <Card className='w-full shadow-xl'>
        <CardContent className='pt-6'>
          <div className='text-center'>
            <div className='mb-4'>
              <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto'>
                <CheckCircle2 className='w-8 h-8 text-green-600' />
              </div>
            </div>
            <h2 className='text-2xl font-bold text-gray-900 mb-2'>
              Mot de passe réinitialisé !
            </h2>
            <p className='text-gray-600 mb-6'>
              Votre mot de passe a été réinitialisé avec succès.
            </p>
            <Button asChild className='w-full'>
              <Link href='/auth/connexion'>
                <ArrowLeft className='mr-2 h-4 w-4' />
                Se connecter
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='w-full shadow-xl'>
      <CardHeader className='space-y-1 text-center'>
        <CardTitle className='text-2xl font-bold tracking-tight'>
          Réinitialiser le mot de passe
        </CardTitle>
        <CardDescription>Choisissez votre nouveau mot de passe</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className='space-y-4'>
          {error && (
            <Alert variant='destructive'>
              <AlertCircle className='h-4 w-4' />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Input
            label='Nouveau mot de passe'
            type='password'
            placeholder='********'
            value={formData.new_password}
            onChange={e => handleChange('new_password', e.target.value)}
            error={!!fieldErrors.new_password}
            helperText={fieldErrors.new_password}
            startIcon={<Lock className='h-4 w-4' />}
            disabled={isLoading}
            required
          />

          <Input
            label='Confirmer le nouveau mot de passe'
            type='password'
            placeholder='********'
            value={formData.confirmNewPassword}
            onChange={e => handleChange('confirmNewPassword', e.target.value)}
            error={!!fieldErrors.confirmNewPassword}
            helperText={fieldErrors.confirmNewPassword}
            startIcon={<Lock className='h-4 w-4' />}
            disabled={isLoading}
            required
          />

          <Button type='submit' disabled={isLoading} className='w-full' size='lg'>
            {isLoading
              ? 'Réinitialisation...'
              : 'Réinitialiser le mot de passe'}
          </Button>

          <div className='text-center'>
            <Link
              href='/auth/connexion'
              className='text-sm text-blue-600 hover:text-blue-500 transition-colors inline-flex items-center'
            >
              <ArrowLeft className='mr-1 h-4 w-4' />
              Retour à la connexion
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}