'use client';

import { useState } from 'react';
import { MapPin, Plus, Trash2, Check } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { cn } from '@/src/lib/utils';

interface Address {
  id: string;
  label: string;
  address: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

interface AddressSectionProps {
  addresses?: Address[];
  onAdd?: (address: Omit<Address, 'id'>) => void;
  onRemove?: (id: string) => void;
  onSetDefault?: (id: string) => void;
  className?: string;
}

export function AddressSection({
  addresses = [],
  onAdd,
  onRemove,
  onSetDefault,
  className,
}: AddressSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Domicile',
    address: '',
    city: '',
    postalCode: '',
  });

  const handleAdd = () => {
    if (!newAddress.address || !newAddress.city || !newAddress.postalCode) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    onAdd?.({
      ...newAddress,
      isDefault: addresses.length === 0,
    });

    setNewAddress({ label: 'Domicile', address: '', city: '', postalCode: '' });
    setIsAdding(false);
  };

  return (
    <Card className={cn('border-gray-100', className)}>
      <div className='p-6 space-y-6'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <MapPin className='h-5 w-5 text-gray-400' />
            <h2 className='font-semibold text-gray-900'>
              Adresses de livraison
            </h2>
          </div>
          <Button
            variant='outline'
            size='sm'
            onClick={() => setIsAdding(!isAdding)}
          >
            <Plus className='h-4 w-4 mr-2' />
            {isAdding ? 'Annuler' : 'Ajouter'}
          </Button>
        </div>

        {isAdding && (
          <div className='p-4 bg-gray-50 rounded-xl space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='label'>Libellé</Label>
              <Input
                id='label'
                value={newAddress.label}
                onChange={e =>
                  setNewAddress({ ...newAddress, label: e.target.value })
                }
                placeholder='Domicile, Travail...'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='address'>Adresse</Label>
              <Input
                id='address'
                value={newAddress.address}
                onChange={e =>
                  setNewAddress({ ...newAddress, address: e.target.value })
                }
                placeholder='123 Rue Example'
              />
            </div>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label htmlFor='city'>Ville</Label>
                <Input
                  id='city'
                  value={newAddress.city}
                  onChange={e =>
                    setNewAddress({ ...newAddress, city: e.target.value })
                  }
                  placeholder='Casablanca'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='postalCode'>Code postal</Label>
                <Input
                  id='postalCode'
                  value={newAddress.postalCode}
                  onChange={e =>
                    setNewAddress({ ...newAddress, postalCode: e.target.value })
                  }
                  placeholder='20000'
                />
              </div>
            </div>
            <Button size='sm' className='w-full' onClick={handleAdd}>
              Ajouter l'adresse
            </Button>
          </div>
        )}

        <div className='space-y-3'>
          {addresses.length === 0 ? (
            <p className='text-sm text-gray-500 text-center py-4'>
              Aucune adresse enregistrée
            </p>
          ) : (
            addresses.map(address => (
              <div
                key={address.id}
                className={cn(
                  'p-4 rounded-xl border-2 transition-all',
                  address.isDefault
                    ? 'border-gray-900 bg-gray-50'
                    : 'border-gray-100 hover:border-gray-200'
                )}
              >
                <div className='flex items-start justify-between'>
                  <div className='flex-1'>
                    <div className='flex items-center gap-2 mb-2'>
                      <span className='font-medium text-gray-900'>
                        {address.label}
                      </span>
                      {address.isDefault && (
                        <span className='text-xs bg-gray-900 text-white px-2 py-0.5 rounded-full'>
                          Par défaut
                        </span>
                      )}
                    </div>
                    <p className='text-sm text-gray-600'>{address.address}</p>
                    <p className='text-sm text-gray-600'>
                      {address.city}, {address.postalCode}
                    </p>
                  </div>
                  <div className='flex items-center gap-2'>
                    {!address.isDefault && (
                      <Button
                        variant='ghost'
                        size='icon'
                        onClick={() => onSetDefault?.(address.id)}
                        className='text-gray-400 hover:text-gray-600'
                      >
                        <Check className='h-4 w-4' />
                      </Button>
                    )}
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={() => onRemove?.(address.id)}
                      className='text-gray-400 hover:text-red-500'
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}

export default AddressSection;
