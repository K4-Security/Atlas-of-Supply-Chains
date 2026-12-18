import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { ConnectionRequestsPage } from '@/component/connection/ConnectionRequestsPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('connection');
  return { title: t('requests.title') };
}

export default function Page() {
  return (
    <FreshOnNavigate>
      <ConnectionRequestsPage />
    </FreshOnNavigate>
  );
}
