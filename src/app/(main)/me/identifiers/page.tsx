import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { IdentifierIssuancePage } from '@/component/identifier/IdentifierIssuancePage';

export const metadata: Metadata = { title: fixedT('identifier')('issuance.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <IdentifierIssuancePage />
    </FreshOnNavigate>
  );
}
