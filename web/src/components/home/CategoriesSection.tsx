'use client';

import { ArrowRight, Package } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';

interface Category {
  id: string;
  name: string;
  image?: string;
  slug: string;
}

interface CategoriesSectionProps {
  categories?: Category[];
}

const defaultCategories: Category[] = [
  { id: '1', name: 'Électronique', slug: 'electronique' },
  { id: '2', name: 'Mode', slug: 'mode' },
  { id: '3', name: 'Maison', slug: 'maison' },
  { id: '4', name: 'Sports', slug: 'sports' },
];

export function CategoriesSection({
  categories = defaultCategories,
}: CategoriesSectionProps) {
  return (
    <section className='container mx-auto px-4 py-16'>
      <h2 className='text-2xl font-bold text-gray-900 mb-8'>Nos Catégories</h2>
      <div className='grid md:grid-cols-2 lg:grid-cols-4 gap-6'>
        {categories.map(category => (
          <Card
            key={category.id}
            className='p-6 hover:shadow-lg transition-shadow cursor-pointer group'
          >
            <div className='h-32 bg-gray-100 rounded-lg mb-4 flex items-center justify-center group-hover:bg-gray-200 transition-colors'>
              <Package className='h-12 w-12 text-gray-400' />
            </div>
            <h3 className='font-semibold text-gray-900 mb-2'>
              {category.name}
            </h3>
            <Button
              variant='ghost'
              size='sm'
              className='w-full group-hover:bg-gray-100'
            >
              <a
                href={`/products?category=${category.slug}`}
                className='flex items-center w-full'
              >
                Voir
                <ArrowRight className='ml-2 h-4 w-4' />
              </a>
            </Button>
          </Card>
        ))}
      </div>
    </section>
  );
}
