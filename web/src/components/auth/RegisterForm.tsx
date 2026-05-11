'use client';

import { useState } from 'react';
import Link from 'next/link';
import { User, Mail, Phone, Lock, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { registerSchema, RegisterFormData } from '@/validators/auth.validator';
import type { z } from 'zod';

interface RegisterFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

// ✅ Type pour le formulaire (inclut les champs frontend uniquement)
interface RegisterFormState extends RegisterFormData {
  confirmPassword: string;
  acceptTerms: boolean;
}

export function RegisterForm({ onSuccess, onError }: RegisterFormProps) {
  const { register, isLoading, error, clearError } = useAuth();
  
  const [formData, setFormData] = useState<RegisterFormState>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '', // ✅ Frontend only
    acceptTerms: false,   // ✅ Frontend only
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (field: keyof RegisterFormState, value: string | boolean) => {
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

    // ✅ Validation manuelle des champs frontend
    const errors: Record<string, string> = {};

    // Vérifier que les mots de passe correspondent
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }

    // Vérifier que les conditions sont acceptées
    if (!formData.acceptTerms) {
      errors.acceptTerms = 'Vous devez accepter les conditions générales';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    // ✅ Validation Zod pour les champs backend
    const zodValidation = registerSchema.safeParse({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
    });

    if (!zodValidation.success) {
      const zodErrors: Record<string, string> = {};
      zodValidation.error.issues.forEach((issue: z.ZodIssue) => {
        const pathKey = issue.path[0]?.toString() || 'firstName';
        zodErrors[pathKey] = issue.message;
      });
      setFieldErrors(zodErrors);
      return;
    }

    const result = await register(zodValidation.data);

    if (result.error) {
      onError?.(result.error);
      return;
    }

    onSuccess?.();
  };

  return (
    <Card className='w-full shadow-xl'>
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

          <Button type='submit' disabled={isLoading} className='w-full' size='lg'>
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