import type { Metadata } from 'next';

import { Suspense } from 'react';

import { fixedT } from '@/i18n/config';

import { InviteSignup } from '@/component/auth/InviteSignup';
import { PageSpinner } from '@/shared/ui/Spinner/PageSpinner';

export const metadata: Metadata = { title: fixedT('auth')('invite.pageTitle') };

export default function InviteSignupPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <InviteSignup />
    </Suspense>
  );
}
