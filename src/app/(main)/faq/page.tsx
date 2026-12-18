import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { FaqPage } from '@/layout/ExamplePages';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('faq') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <FaqPage />
    </FreshOnNavigate>
  );
}
