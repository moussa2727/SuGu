'use client';

import { useState } from 'react';
import { User, Mail, Phone, Lock, Save } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { cn } from '@/src/lib/utils';

interface ProfileFormProps {
  user: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  onUpdate: (data: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    password?: string;
  }) => void;
  loading?: boolean;
  className?: string;
}

export function ProfileForm({
  user,
  onUpdate,
  loading,
  className,
}: ProfileFormProps) {
  const [formData, setFormData] = useState({
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email || '',
    phone: user.phone || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      password?: string;
    } = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
    };

    if (formData.newPassword) {
      if (formData.newPassword !== formData.confirmPassword) {
        alert('Les mots de passe ne correspondent pas');
        return;
      }
      data.password = formData.newPassword;
    }

    onUpdate(data);
  };

  return (
    <Card className={cn('border-gray-100', className)}>
      <form onSubmit={handleSubmit} className='p-6 space-y-6'>
        <div className='flex items-center gap-2 mb-6'>
          <User className='h-5 w-5 text-gray-400' />
          <h2 className='font-semibold text-gray-900'>
            Informations personnelles
          </h2>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='firstName'>Prénom</Label>
            <Input
              id='firstName'
              value={formData.firstName}
              onChange={e =>
                setFormData({ ...formData, firstName: e.target.value })
              }
              placeholder='Jean'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='lastName'>Nom</Label>
            <Input
              id='lastName'
              value={formData.lastName}
              onChange={e =>
                setFormData({ ...formData, lastName: e.target.value })
              }
              placeholder='Dupont'
            />
          </div>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='email' className='flex items-center gap-2'>
            <Mail className='h-4 w-4' />
            Email
          </Label>
          <Input
            id='email'
            type='email'
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
            placeholder='jean.dupont@example.com'
          />
        </div>

        <div className='space-y-2'>
          <Label htmlFor='phone' className='flex items-center gap-2'>
            <Phone className='h-4 w-4' />
            Téléphone
          </Label>
          <Input
            id='phone'
            type='tel'
            value={formData.phone}
            onChange={e => setFormData({ ...formData, phone: e.target.value })}
            placeholder='+212 600 000 000'
          />
        </div>

        <div className='border-t border-gray-100 pt-6'>
          <div className='flex items-center gap-2 mb-4'>
            <Lock className='h-5 w-5 text-gray-400' />
            <h2 className='font-semibold text-gray-900'>
              Changer le mot de passe
            </h2>
          </div>

          <div className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='newPassword'>Nouveau mot de passe</Label>
              <Input
                id='newPassword'
                type='password'
                value={formData.newPassword}
                onChange={e =>
                  setFormData({ ...formData, newPassword: e.target.value })
                }
                placeholder='••••••••'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='confirmPassword'>Confirmer le mot de passe</Label>
              <Input
                id='confirmPassword'
                type='password'
                value={formData.confirmPassword}
                onChange={e =>
                  setFormData({ ...formData, confirmPassword: e.target.value })
                }
                placeholder='••••••••'
              />
            </div>
          </div>
        </div>

        <Button
          type='submit'
          size='lg'
          className='w-full bg-gray-900 hover:bg-gray-800'
          disabled={loading}
        >
          <Save className='h-5 w-5 mr-2' />
          {loading ? 'Enregistrement...' : 'Enregistrer'}
        </Button>
      </form>
    </Card>
  );
}

export default ProfileForm;
