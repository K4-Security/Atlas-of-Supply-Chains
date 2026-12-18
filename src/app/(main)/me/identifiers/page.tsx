import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { IdentifierIssuancePage } from '@/component/identifier/IdentifierIssuancePage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('identifier');
  return { title: t('issuance.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <IdentifierIssuancePage />
    </FreshOnNavigate>
  );
}
