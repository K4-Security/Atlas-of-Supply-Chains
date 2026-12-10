import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

export const metadata: Metadata = { title: fixedT('connection')('requests.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.connectionRequests} />
    </FreshOnNavigate>
  );
}
