import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ROUTES } from '@/shared/config';
import { LegacyRedirect } from '@/layout/LegacyRedirect';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding');
  return { title: t('verification.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <LegacyRedirect to={ROUTES.dataRequest} />
    </FreshOnNavigate>
  );
}
