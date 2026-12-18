import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { PartnerSearchPage } from '@/component/connection/PartnerSearchPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('company');
  return { title: t('search.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <PartnerSearchPage />
    </FreshOnNavigate>
  );
}
