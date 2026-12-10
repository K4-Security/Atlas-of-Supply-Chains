import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { SupportPage } from '@/layout/ExamplePages';

export const metadata: Metadata = { title: fixedT('nav')('support') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <SupportPage />
    </FreshOnNavigate>
  );
}
