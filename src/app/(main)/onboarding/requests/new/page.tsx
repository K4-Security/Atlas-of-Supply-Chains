import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { NewDataRequestPage } from '@/component/onboarding/DataRequestPage';

export const metadata: Metadata = { title: fixedT('onboarding')('request.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <NewDataRequestPage />
    </FreshOnNavigate>
  );
}
