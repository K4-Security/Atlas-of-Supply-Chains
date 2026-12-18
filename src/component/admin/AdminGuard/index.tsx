'use client';

import { useEffect, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { useRouter } from '@/i18n/navigation';
import { useAdminSessionQuery } from '@/query/admin';
import { useMeQuery } from '@/query/auth';
import { loginPath, ROUTES } from '@/shared/config';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Spinner } from '@/shared/ui/Spinner';
import { StateView } from '@/shared/ui/StateView';
import { useUserStore } from '@/store/authStore';

/** Shows its children only to a signed-in operator; a company account sees a 403 view, a visitor goes to sign-in. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const session = useAdminSessionQuery();
  const me = useMeQuery();
  const signedOut = session.data === null && me.data === null;

  useEffect(() => {
    if (!signedOut) return;
    router.replace(useUserStore.getState().signedOutByUser ? ROUTES.login : loginPath(ROUTES.admin));
  }, [signedOut, router]);

  if (session.data === undefined && session.error) {
    return <ErrorState layout="page" error={session.error} ns="admin" onRetry={() => void session.refetch()} />;
  }
  if (session.data) return children;
  if (session.data === null && me.data) {
    return (
      <StateView
        layout="page"
        title={t('forbidden.title')}
        description={t('forbidden.description')}
        actions={<ButtonLink href={ROUTES.dashboard}>{t('forbidden.toDashboard')}</ButtonLink>}
      />
    );
  }
  return <Spinner label={tCommon('state.loading')} layout="page" />;
}
