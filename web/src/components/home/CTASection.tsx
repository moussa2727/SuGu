'use client';

import { ArrowRight } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface CTASectionProps {
  title?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
}

export function CTASection({
  title = 'Prêt à commencer?',
  description = 'Rejoignez des milliers de clients satisfaits',
  ctaText = 'Créer un compte',
  ctaHref = '/auth/inscription',
}: CTASectionProps) {
  return (
    <section className='container mx-auto px-4 py-16'>
      <div className='bg-gray-900 rounded-2xl p-12 text-center text-white'>
        <h2 className='text-3xl font-bold mb-4'>{title}</h2>
        <p className='text-gray-300 mb-8 max-w-2xl mx-auto'>{description}</p>
        <Button size='lg' className='bg-white text-gray-900 hover:bg-gray-100'>
          <a href={ctaHref} className='flex items-center'>
            {ctaText}
            <ArrowRight className='ml-2 h-4 w-4' />
          </a>
        </Button>
      </div>
    </section>
  );
}
