import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ConnectionRequestsPage } from '@/component/connection/ConnectionRequestsPage';

export const metadata: Metadata = { title: fixedT('connection')('requests.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <ConnectionRequestsPage />
    </FreshOnNavigate>
  );
}
