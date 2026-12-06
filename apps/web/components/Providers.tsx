'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth';
import { ConfigProvider } from '@/lib/config';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider>
      <AuthProvider>{children}</AuthProvider>
    </ConfigProvider>
  );
}
