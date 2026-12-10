import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { IntegrationPendingPage } from '@/component/onboarding/IntegrationPendingPage';

export const metadata: Metadata = { title: fixedT('onboarding')('integration.assets.title') };

export default function Page() {
  return <IntegrationPendingPage view="assets" />;
}
