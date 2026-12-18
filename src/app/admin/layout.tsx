import { NextIntlClientProvider } from 'next-intl';

import { AdminGuard } from '@/component/admin/AdminGuard';
import { getAdminLocale } from '@/i18n/admin';
import { loadMessages } from '@/i18n/messages';

// The admin language comes from a cookie, so the segment renders per request like the root layout.
export const instant = false;

/** Admin pages get their own message provider so they render in Korean on the server and the client alike. */
export default async function AdminLayout({ children }: LayoutProps<'/admin'>) {
  const locale = await getAdminLocale();
  const messages = await loadMessages(locale);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div lang={locale}>
        <AdminGuard>{children}</AdminGuard>
      </div>
    </NextIntlClientProvider>
  );
}
