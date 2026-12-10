import type { Metadata } from 'next';
import { LANG } from '@/i18n/config';
import { pretendard } from '@/styles/fonts';

import { Providers } from './providers';
import 'flag-icons/css/flag-icons.min.css';
import '@/styles/tokens.css';
import './globals.css';
import '@/styles/utilities.css';

export const metadata: Metadata = {
  title: { default: 'Atlas of Supply Chains', template: '%s · Atlas of Supply Chains' },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang={LANG} className={pretendard.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
