import type { Metadata } from 'next';

import { AdminDashboardPage } from '@/component/admin/AdminDashboardPage';
import { getAdminLocale } from '@/i18n/admin';
import { loadMessages } from '@/i18n/messages';

export async function generateMetadata(): Promise<Metadata> {
  const messages = await loadMessages(await getAdminLocale());
  return { title: messages.admin.meta.title, robots: { index: false, follow: false } };
}

export default function AdminPage() {
  return <AdminDashboardPage />;
}
