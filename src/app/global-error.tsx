'use client';

import '@/styles/tokens.css';
import './globals.css';
import '@/styles/utilities.css';

import { Providers } from './providers';
import { CrashView } from '@/layout/CrashView';
import { LANG } from '@/i18n/config';

/** Provides a standalone document for failures that bypass the normal root layout. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang={LANG}>
      <body>
        <Providers>
          <CrashView error={error} retry={retry} />
        </Providers>
      </body>
    </html>
  );
}
