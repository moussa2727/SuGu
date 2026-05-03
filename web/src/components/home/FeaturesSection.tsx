'use client';

import { Package, Truck, Shield, Headphones } from 'lucide-react';
import { Card } from '@/src/components/ui/card';

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface FeaturesSectionProps {
  features?: Feature[];
}

const defaultFeatures: Feature[] = [
  {
    icon: <Package className='h-6 w-6' />,
    title: 'Large Catalogue',
    description: 'Des milliers de produits disponibles',
  },
  {
    icon: <Truck className='h-6 w-6' />,
    title: 'Livraison Rapide',
    description: 'Livraison partout au Maroc',
  },
  {
    icon: <Shield className='h-6 w-6' />,
    title: 'Paiement Sécurisé',
    description: 'Transactions 100% sécurisées',
  },
  {
    icon: <Headphones className='h-6 w-6' />,
    title: 'Support 24/7',
    description: 'Assistance client disponible',
  },
];

export function FeaturesSection({
  features = defaultFeatures,
}: FeaturesSectionProps) {
  return (
    <section className='container mx-auto px-4 py-16'>
      <div className='grid md:grid-cols-2 lg:grid-cols-4 gap-6'>
        {features.map((feature, index) => (
          <Card
            key={index}
            className='p-6 text-center hover:shadow-lg transition-shadow'
          >
            <div className='flex justify-center mb-4 text-gray-900'>
              {feature.icon}
            </div>
            <h3 className='font-semibold text-gray-900 mb-2'>
              {feature.title}
            </h3>
            <p className='text-sm text-gray-600'>{feature.description}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
