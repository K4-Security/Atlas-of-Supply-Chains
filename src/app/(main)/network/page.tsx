import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { NetworkMapPage } from '@/component/network/NetworkMapPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('network');
  return { title: t('title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <NetworkMapPage />
    </FreshOnNavigate>
  );
}
