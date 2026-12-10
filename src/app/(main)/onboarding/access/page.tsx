import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { IntegrationPendingPage } from '@/component/onboarding/IntegrationPendingPage';

export const metadata: Metadata = { title: fixedT('onboarding')('integration.access.title') };

export default function Page() {
  return <IntegrationPendingPage view="access" />;
}
