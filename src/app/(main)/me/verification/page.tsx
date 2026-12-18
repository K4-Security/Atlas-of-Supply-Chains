import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('identifier');
  return { title: t('verification.title') };
}

// Identity verification is now part of My Company (Registered identifiers).
export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.myCompany} />
    </FreshOnNavigate>
  );
}
