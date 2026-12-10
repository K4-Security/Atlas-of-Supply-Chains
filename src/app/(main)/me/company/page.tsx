import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { CompanyInfoPage } from '@/component/company/CompanyInfoPage';

export const metadata: Metadata = { title: fixedT('company')('info.title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <CompanyInfoPage />
    </FreshOnNavigate>
  );
}
