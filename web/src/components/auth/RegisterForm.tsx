'use client';

import { useState } from 'react';
import Link from 'next/link';
import { User, Mail, Phone, Lock, AlertCircle, FileText } from 'lucide-react';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/src/components/ui/card';
import { Checkbox } from '@/src/components/ui/checkbox';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { useAuth } from '@/src/hooks/useAuth';
import { RegisterData } from '@/src/types/auth.types';
import { registerSchema } from '@/src/validators';

interface RegisterFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function RegisterForm({ onSuccess, onError }: RegisterFormProps) {
  const { register, isLoading, error, clearError } = useAuth();
  const [formData, setFormData] = useState<RegisterData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (field: keyof RegisterData, value: string | boolean) => {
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
      const validation = registerSchema.safeParse(formData);

      if (!validation.success) {
        console.log(
          '[RegisterForm] Validation échouée:',
          validation.error.issues
        );
        const errors: Record<string, string> = {};
        validation.error.issues.forEach(issue => {
          const pathKey = String(issue.path[0]);
          errors[pathKey] = issue.message;
        });
        setFieldErrors(errors);
        return;
      }

      console.log('[RegisterForm] Validation réussie, appel register...');
      const result = await register(validation.data);

      if (result.error) {
        console.log('[RegisterForm] Erreur register:', result.error);
        onError?.(result.error);
        return;
      }

      console.log('[RegisterForm] Succès !');
      onSuccess?.();
    } catch (err) {
      console.error('[RegisterForm] Exception:', err);
      const errorMessage =
        err instanceof Error ? err.message : "Erreur d'inscription";
      onError?.(errorMessage);
    }
  };

  return (
    <Card className='w-full shadow-xl' animated>
      <CardHeader className='space-y-1 text-center'>
        <CardTitle className='text-2xl font-bold tracking-tight'>
          Inscription
        </CardTitle>
        <CardDescription>Créez votre compte pour commencer</CardDescription>
      </CardHeader>
      <CardContent className='py-3'>
        <form onSubmit={handleSubmit} className='space-y-2'>
          {error && (
            <Alert variant='destructive'>
              <AlertCircle className='h-4 w-4' />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className='grid grid-cols-2 gap-4'>
            <Input
              label='Prénom'
              type='text'
              placeholder='Jean'
              value={formData.firstName}
              onChange={e => handleChange('firstName', e.target.value)}
              error={!!fieldErrors.firstName}
              helperText={fieldErrors.firstName}
              startIcon={<User className='h-4 w-4' />}
              disabled={isLoading}
              required
            />

            <Input
              label='Nom'
              type='text'
              placeholder='Dupont'
              value={formData.lastName}
              onChange={e => handleChange('lastName', e.target.value)}
              error={!!fieldErrors.lastName}
              helperText={fieldErrors.lastName}
              startIcon={<User className='h-4 w-4' />}
              disabled={isLoading}
              required
            />
          </div>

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
            label='Téléphone'
            type='tel'
            placeholder='+33 6 12 34 56 78'
            value={formData.phone}
            onChange={e => handleChange('phone', e.target.value)}
            error={!!fieldErrors.phone}
            helperText={fieldErrors.phone}
            startIcon={<Phone className='h-4 w-4' />}
            disabled={isLoading}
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

          <Input
            label='Confirmer le mot de passe'
            type='password'
            placeholder='********'
            value={formData.confirmPassword}
            onChange={e => handleChange('confirmPassword', e.target.value)}
            error={!!fieldErrors.confirmPassword}
            helperText={fieldErrors.confirmPassword}
            startIcon={<Lock className='h-4 w-4' />}
            disabled={isLoading}
            required
          />

          <div className='space-y-3'>
            <div className='flex items-start space-x-2'>
              <Checkbox
                id='acceptTerms'
                checked={formData.acceptTerms}
                onCheckedChange={(checked: boolean | 'indeterminate') =>
                  handleChange('acceptTerms', checked === true)
                }
                disabled={isLoading}
              />
              <div className='grid gap-1.5 leading-none'>
                <Label
                  htmlFor='acceptTerms'
                  className='text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
                >
                  J&apos;accepte les{' '}
                  <Link
                    href='/terms'
                    className='text-blue-600 hover:text-blue-500'
                  >
                    conditions générales
                  </Link>
                </Label>
                {fieldErrors.acceptTerms && (
                  <p className='text-sm text-red-600'>
                    {fieldErrors.acceptTerms}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Button type='submit' loading={isLoading} fullWidth size='lg'>
            {isLoading ? 'Inscription en cours...' : "S'inscrire"}
          </Button>

          <div className='text-center text-sm'>
            <span className='text-gray-600'>Vous avez déjà un compte ? </span>
            <Link
              href='/auth/connexion'
              className='text-blue-600 hover:text-blue-500 font-medium transition-colors'
            >
              Se connecter
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
