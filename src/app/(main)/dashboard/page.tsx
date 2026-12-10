import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { DashboardPage } from '@/component/dashboard/DashboardPage';

export const metadata: Metadata = { title: fixedT('dashboard')('title') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <DashboardPage />
    </FreshOnNavigate>
  );
}
