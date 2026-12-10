import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { NetworkMapPage } from '@/component/network/NetworkMapPage';

export const metadata: Metadata = { title: fixedT('network')('title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <NetworkMapPage />
    </FreshOnNavigate>
  );
}
