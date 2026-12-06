import type { Metadata } from 'next';
import { CheckClient } from '@/components/check/CheckClient';

export const metadata: Metadata = { title: 'Loan health check' };

export default function Page() {
  return <CheckClient />;
}
