import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

export const metadata: Metadata = { title: fixedT('network')('title') };

// Supply Chain Map moved out of Connect with companies to its own menu.
export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.network} />
    </FreshOnNavigate>
  );
}
