import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { DataRequestsPage } from '@/component/onboarding/DataRequestsPage';

export const metadata: Metadata = { title: fixedT('onboarding')('requestsPage.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <DataRequestsPage />
    </FreshOnNavigate>
  );
}
