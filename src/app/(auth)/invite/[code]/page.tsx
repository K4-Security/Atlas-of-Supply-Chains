import type { Metadata } from 'next';

import { Suspense } from 'react';

import { getTranslations } from 'next-intl/server';

import { InviteSignup } from '@/component/auth/InviteSignup';
import { PageSpinner } from '@/shared/ui/Spinner/PageSpinner';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('invite.pageTitle') };
}

export default function InviteSignupPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <InviteSignup />
    </Suspense>
  );
}
