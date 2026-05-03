'use client';

import { ArrowRight } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface HeroSectionProps {
  title?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
}

const HeroSection = ({
  title = 'Bienvenue sur SuGu',
  description = 'Découvrez notre marketplace en ligne',
  ctaText = 'Explorer',
  ctaHref = '/products',
}: HeroSectionProps) => {
  return (
    <section className='container mx-auto px-4 py-24 text-center'>
      <h1 className='text-5xl md:text-6xl font-bold text-gray-900 mb-6'>
        {title}
      </h1>
      <p className='text-xl text-gray-600 mb-8 max-w-2xl mx-auto'>
        {description}
      </p>
      <Button size='lg' className='bg-gray-900 hover:bg-gray-800'>
        <a href={ctaHref} className='flex items-center'>
          {ctaText}
          <ArrowRight className='ml-2 h-4 w-4' />
        </a>
      </Button>
    </section>
  );
};
export default HeroSection;
