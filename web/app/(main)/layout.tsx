'use client';

// app/(main)/layout.tsx

import { Suspense } from 'react';
import { MainLoader } from '@/components/shared/main-loader';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<MainLoader />}>
      <main className='min-h-full flex flex-col'>{children}</main>
    </Suspense>
  );
}