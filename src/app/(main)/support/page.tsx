import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { SupportPage } from '@/layout/ExamplePages';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('support') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <SupportPage />
    </FreshOnNavigate>
  );
}
