import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { NewDataRequestPage } from '@/component/onboarding/DataRequestPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding');
  return { title: t('request.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <NewDataRequestPage />
    </FreshOnNavigate>
  );
}
