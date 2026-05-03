'use client';

import { useState } from 'react';
import { Building2, Globe, MapPin, Save } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import { cn } from '@/src/lib/utils';

interface CompanyFormProps {
  company?: {
    companyName?: string;
    companySlug?: string;
    logoUrl?: string;
    description?: string;
    address?: string;
    city?: string;
    country?: string;
    website?: string;
    siret?: string;
  };
  onSubmit: (data: {
    companyName: string;
    companySlug?: string;
    logoUrl?: string;
    description?: string;
    address?: string;
    city?: string;
    country?: string;
    website?: string;
    siret?: string;
  }) => void;
  loading?: boolean;
  className?: string;
}

export function CompanyForm({
  company,
  onSubmit,
  loading,
  className,
}: CompanyFormProps) {
  const [formData, setFormData] = useState({
    companyName: company?.companyName || '',
    companySlug: company?.companySlug || '',
    logoUrl: company?.logoUrl || '',
    description: company?.description || '',
    address: company?.address || '',
    city: company?.city || '',
    country: company?.country || 'MA',
    website: company?.website || '',
    siret: company?.siret || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.companyName || formData.companyName.length < 2) {
      alert('Le nom de la société doit contenir au moins 2 caractères');
      return;
    }

    onSubmit({
      companyName: formData.companyName,
      companySlug: formData.companySlug || undefined,
      logoUrl: formData.logoUrl || undefined,
      description: formData.description || undefined,
      address: formData.address || undefined,
      city: formData.city || undefined,
      country: formData.country || undefined,
      website: formData.website || undefined,
      siret: formData.siret || undefined,
    });
  };

  const generateSlug = () => {
    const slug = formData.companyName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    setFormData({ ...formData, companySlug: slug });
  };

  return (
    <Card className={cn('border-gray-100', className)}>
      <form onSubmit={handleSubmit} className='p-6 space-y-6'>
        <div className='flex items-center gap-2 mb-6'>
          <Building2 className='h-5 w-5 text-gray-400' />
          <h2 className='font-semibold text-gray-900'>
            {company ? 'Modifier ma société' : 'Créer ma société'}
          </h2>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='companyName'>Nom de la société *</Label>
            <Input
              id='companyName'
              value={formData.companyName}
              onChange={e =>
                setFormData({ ...formData, companyName: e.target.value })
              }
              placeholder='Ma Société'
              required
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='companySlug'>Slug (URL)</Label>
            <div className='flex gap-2'>
              <Input
                id='companySlug'
                value={formData.companySlug}
                onChange={e =>
                  setFormData({ ...formData, companySlug: e.target.value })
                }
                placeholder='ma-societe'
              />
              <Button
                type='button'
                variant='outline'
                size='icon'
                onClick={generateSlug}
              >
                <Globe className='h-4 w-4' />
              </Button>
            </div>
          </div>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='logoUrl'>URL du logo</Label>
          <Input
            id='logoUrl'
            value={formData.logoUrl}
            onChange={e =>
              setFormData({ ...formData, logoUrl: e.target.value })
            }
            placeholder='https://logo.png'
          />
        </div>

        <div className='space-y-2'>
          <Label htmlFor='description'>Description</Label>
          <Textarea
            id='description'
            value={formData.description}
            onChange={e =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder='Description de votre société...'
            rows={3}
          />
        </div>

        <div className='space-y-2'>
          <Label htmlFor='address' className='flex items-center gap-2'>
            <MapPin className='h-4 w-4' />
            Adresse
          </Label>
          <Input
            id='address'
            value={formData.address}
            onChange={e =>
              setFormData({ ...formData, address: e.target.value })
            }
            placeholder='123 Rue Example'
          />
        </div>

        <div className='grid grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='city'>Ville</Label>
            <Input
              id='city'
              value={formData.city}
              onChange={e => setFormData({ ...formData, city: e.target.value })}
              placeholder='Casablanca'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='country'>Pays (code ISO)</Label>
            <Input
              id='country'
              value={formData.country}
              onChange={e =>
                setFormData({ ...formData, country: e.target.value })
              }
              placeholder='MA'
              maxLength={5}
            />
          </div>
        </div>

        <div className='grid grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='website'>Site web</Label>
            <Input
              id='website'
              value={formData.website}
              onChange={e =>
                setFormData({ ...formData, website: e.target.value })
              }
              placeholder='https://masociete.ma'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='siret'>SIRET</Label>
            <Input
              id='siret'
              value={formData.siret}
              onChange={e =>
                setFormData({ ...formData, siret: e.target.value })
              }
              placeholder='123456789'
              maxLength={20}
            />
          </div>
        </div>

        <Button
          type='submit'
          disabled={loading}
          className='w-full bg-gray-900 hover:bg-gray-800'
        >
          <Save className='h-4 w-4 mr-2' />
          {loading
            ? 'Enregistrement...'
            : company
              ? 'Mettre à jour'
              : 'Créer ma société'}
        </Button>
      </form>
    </Card>
  );
}

export default CompanyForm;
