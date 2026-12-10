import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { PartnerSearchPage } from '@/component/connection/PartnerSearchPage';

export const metadata: Metadata = { title: fixedT('company')('search.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <PartnerSearchPage />
    </FreshOnNavigate>
  );
}
