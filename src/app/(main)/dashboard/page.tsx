import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { DashboardPage } from '@/component/dashboard/DashboardPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('dashboard');
  return { title: t('title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <DashboardPage />
    </FreshOnNavigate>
  );
}
