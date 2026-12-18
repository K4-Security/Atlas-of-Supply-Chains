import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { DataRequestsPage } from '@/component/onboarding/DataRequestsPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding');
  return { title: t('requestsPage.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <DataRequestsPage />
    </FreshOnNavigate>
  );
}
