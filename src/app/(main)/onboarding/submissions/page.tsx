import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

const RECEIVED = { view: 'received' };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding');
  return { title: t('requestsPage.title') };
}

// Received data requests became the Received tab of Connect data.
export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.dataRequest} params={RECEIVED} />
    </FreshOnNavigate>
  );
}
