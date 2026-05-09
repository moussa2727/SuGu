'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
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
import { forgotPasswordSchema, ForgotPasswordFormData } from '@/validators/auth.validator';
import type { z } from 'zod';

interface ForgotPasswordFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function ForgotPasswordForm({
  onSuccess,
  onError,
}: ForgotPasswordFormProps) {
  const { forgotPassword, isLoading, error, clearError } = useAuth();
  const [formData, setFormData] = useState<ForgotPasswordFormData>({
    email: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleChange = (field: keyof ForgotPasswordFormData, value: string) => {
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
      const validation = forgotPasswordSchema.safeParse(formData);

      if (!validation.success) {
        const errors: Record<string, string> = {};
        validation.error.issues.forEach((issue: z.ZodIssue) => {
          const pathKey = issue.path[0]?.toString() || 'email';
          errors[pathKey] = issue.message;
        });
        setFieldErrors(errors);
        return;
      }

      const result = await forgotPassword(validation.data);

      if (result.error) {
        onError?.(result.error);
        return;
      }

      setIsSubmitted(true);
      onSuccess?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Erreur lors de la demande';
      onError?.(errorMessage);
    }
  };

  if (isSubmitted) {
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
              Email envoyé !
            </h2>
            <p className='text-gray-600 mb-6'>
              Si l&apos;email <strong>{formData.email}</strong> existe dans
              notre base de données, vous recevrez un email avec les
              instructions pour réinitialiser votre mot de passe.
            </p>
            <Button asChild className='w-full'>
              <Link href='/auth/connexion'>
                <ArrowLeft className='mr-2 h-4 w-4' />
                Retour à la connexion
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
          Mot de passe oublié
        </CardTitle>
        <CardDescription>
          Entrez votre email pour recevoir un lien de réinitialisation
        </CardDescription>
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
            label='Email'
            type='email'
            placeholder='vous@exemple.com'
            value={formData.email}
            onChange={e => handleChange('email', e.target.value)}
            error={!!fieldErrors.email}
            helperText={fieldErrors.email}
            startIcon={<Mail className='h-4 w-4' />}
            disabled={isLoading}
            required
          />

          <Button type='submit' disabled={isLoading} className='w-full' size='lg'>
            {isLoading
              ? 'Envoi en cours...'
              : 'Envoyer le lien de réinitialisation'}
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