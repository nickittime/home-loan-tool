import type { Metadata } from 'next';
import { PartnerPanel } from '@/components/partner/PartnerPanel';

export const metadata: Metadata = { title: 'Partner panel' };

export default function Page() {
  return <PartnerPanel />;
}
