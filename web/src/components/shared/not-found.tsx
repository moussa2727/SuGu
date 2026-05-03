'use client';

import Link from 'next/link';
import { FileQuestion, Home, ArrowLeft } from 'lucide-react';

interface NotFoundProps {
  title?: string;
  description?: string;
  showBackButton?: boolean;
  showHomeButton?: boolean;
}

export function NotFound({
  title = 'Page introuvable',
  description = "La page que vous recherchez n'existe pas ou a été déplacée.",
  showBackButton = true,
  showHomeButton = true,
}: NotFoundProps) {
  return (
    <div className='min-h-[60vh] flex items-center justify-center'>
      <div className='text-center px-4'>
        {/* Icône */}
        <div className='mb-6 inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full'>
          <FileQuestion className='h-10 w-10 text-blue-600' />
        </div>

        {/* Titre */}
        <h1 className='text-4xl font-bold text-gray-900 mb-4'>404</h1>
        <h2 className='text-2xl font-semibold text-gray-800 mb-2'>{title}</h2>
        <p className='text-gray-600 mb-8 max-w-md mx-auto'>{description}</p>

        {/* Boutons */}
        <div className='flex flex-col sm:flex-row gap-4 justify-center'>
          {showBackButton && (
            <button
              onClick={() => window.history.back()}
              className='inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors'
            >
              <ArrowLeft className='h-4 w-4' />
              Retour
            </button>
          )}
          {showHomeButton && (
            <Link
              href='/'
              className='inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-700 transition-colors'
            >
              <Home className='h-4 w-4' />
              Accueil
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
