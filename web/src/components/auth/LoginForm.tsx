'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';
import { LoginCredentials } from '@/src/types/auth.types';
import { loginSchema } from '@/src/validators';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '../ui/card';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface LoginFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function LoginForm({ onSuccess, onError }: LoginFormProps) {
  const { login, isLoading, error, clearError } = useAuth();
  const [formData, setFormData] = useState<LoginCredentials>({
    email: '',
    password: '',
    remember_me: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (
    field: keyof LoginCredentials,
    value: string | boolean
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));

    // Effacer l'erreur du champ lorsque l'utilisateur tape
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({ ...prev, [field]: '' }));
    }
    // Effacer l'erreur globale
    if (error) {
      clearError();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Validation avec Zod
      const validation = loginSchema.safeParse(formData);

      if (!validation.success) {
        const errors: Record<string, string> = {};
        validation.error.issues.forEach(issue => {
          const pathKey = String(issue.path[0]);
          errors[pathKey] = issue.message;
        });
        setFieldErrors(errors);
        return;
      }

      const result = await login(validation.data);

      if (result.error) {
        onError?.(result.error);
        return;
      }

      onSuccess?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Erreur de connexion';
      onError?.(errorMessage);
    }
  };

  return (
    <Card className='w-full shadow-xl' animated>
      <CardHeader className='space-y-1 text-center'>
        <CardTitle className='text-2xl font-bold tracking-tight'>
          Connexion
        </CardTitle>
        <CardDescription>
          Entrez vos identifiants pour accéder à votre compte
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className='space-y-4'>
          {error && (
            <Alert variant='destructive'>
              <AlertCircle className='h-4 w-4' />
              <AlertDescription>
                {typeof error === 'string'
                  ? error
                  : (error as { message?: string })?.message ||
                    'Une erreur est survenue'}
              </AlertDescription>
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

          <Input
            label='Mot de passe'
            type='password'
            placeholder='********'
            value={formData.password}
            onChange={e => handleChange('password', e.target.value)}
            error={!!fieldErrors.password}
            helperText={fieldErrors.password}
            startIcon={<Lock className='h-4 w-4' />}
            disabled={isLoading}
            required
          />

          <div className='flex items-center justify-between'>
            <div className='flex items-center space-x-2'>
              <Checkbox
                id='remember_me'
                checked={formData.remember_me}
                onCheckedChange={(checked: boolean | 'indeterminate') =>
                  handleChange('remember_me', checked === true)
                }
                disabled={isLoading}
              />
              <Label
                htmlFor='remember_me'
                className='text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
              >
                Se souvenir de moi
              </Label>
            </div>

            <Link
              href='/auth/mot-de-passe-oublie'
              className='text-sm text-blue-600 hover:text-blue-500 transition-colors'
            >
              Mot de passe oublié ?
            </Link>
          </div>

          <Button type='submit' loading={isLoading} fullWidth size='lg'>
            {isLoading ? 'Connexion en cours...' : 'Se connecter'}
          </Button>

          <div className='text-center text-sm'>
            <span className='text-gray-600'>Pas encore de compte ? </span>
            <Link
              href='/auth/inscription'
              className='text-blue-600 hover:text-blue-500 font-medium transition-colors'
            >
              S&apos;inscrire
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
