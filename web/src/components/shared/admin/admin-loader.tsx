'use client';

import { Loader2 } from 'lucide-react';

export function AdministratorsLoader() {
  return (
    <div className='min-h-screen flex items-center justify-center'>
      <div className='flex flex-col items-center gap-4'>
        <Loader2 className='h-8 w-8 animate-spin text-blue-600' />
        <p className='text-gray-600'>Chargement du tableau de bord...</p>
      </div>
    </div>
  );
}
