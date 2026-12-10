import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

const RECEIVED = { view: 'received' };

export const metadata: Metadata = { title: fixedT('onboarding')('requestsPage.title') };

// Received data requests became the Received tab of Connect data.
export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.dataRequest} params={RECEIVED} />
    </FreshOnNavigate>
  );
}
