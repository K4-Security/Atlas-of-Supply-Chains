import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { CompanyInfoPage } from '@/component/company/CompanyInfoPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('company');
  return { title: t('info.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <CompanyInfoPage />
    </FreshOnNavigate>
  );
}
