import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/Providers';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import '@fontsource-variable/montserrat';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'SahiRate: check your home loan, find the right rate', template: '%s · SahiRate' },
  description: 'Check your home loan and compare indicative offers on SahiRate. Estimates only.',
  applicationName: 'SahiRate',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#000000', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Providers>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
