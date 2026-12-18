import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { IntegrationPendingPage } from '@/component/onboarding/IntegrationPendingPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding');
  return { title: t('integration.assets.title') };
}

export default function Page() {
  return <IntegrationPendingPage view="assets" />;
}
