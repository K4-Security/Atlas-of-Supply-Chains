'use client';

import '@/styles/tokens.css';
import './globals.css';
import '@/styles/utilities.css';

import { Providers } from './providers';
import { CrashView } from '@/layout/CrashView';
import { NextIntlClientProvider } from 'next-intl';

import { en as messages } from '@/i18n/messages';
import { defaultLocale } from '@/i18n/config';

/** Provides a standalone document for failures that bypass the normal root layout; it renders in the default locale. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang={defaultLocale}>
      <body>
        <NextIntlClientProvider locale={defaultLocale} messages={messages}>
          <Providers>
            <CrashView error={error} retry={retry} />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
