import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('connection');
  return { title: t('requests.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.connectionRequests} />
    </FreshOnNavigate>
  );
}
