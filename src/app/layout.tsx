// Import global styles first to prevent FOUC
import './globals.css';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';

import { pretendard } from '@/styles/fonts';

import { Providers } from './providers';
import 'flag-icons/css/flag-icons.min.css';
import '@/styles/tokens.css';
import '@/styles/utilities.css';

export const metadata: Metadata = {
  title: { default: 'Atlas of Supply Chains', template: '%s · Atlas of Supply Chains' },
};

// The language comes from a cookie and changes every message on the page, so no part can be prerendered.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const locale = await getLocale();

  return (
    <html lang={locale} className={pretendard.variable}>
      <body>
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
