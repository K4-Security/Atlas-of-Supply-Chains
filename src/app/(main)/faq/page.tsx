import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { FreshOnNavigate } from '@/shared/ui/FreshOnNavigate';
import { FaqPage } from '@/layout/ExamplePages';

export const metadata: Metadata = { title: fixedT('nav')('faq') };

export default function Page() {
  return (
    <FreshOnNavigate>
      <FaqPage />
    </FreshOnNavigate>
  );
}
