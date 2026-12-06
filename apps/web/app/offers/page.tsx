import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OffersClient } from '@/components/offers/OffersClient';
import { Loading } from '@/components/ui';

export const metadata: Metadata = { title: 'Indicative offers' };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <OffersClient />
    </Suspense>
  );
}
