'use client';

import { useEffect, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { loginPath, ROUTES, safeNextPath } from '@/shared/config';
import { useMeQuery } from '@/query/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Spinner } from '@/shared/ui/Spinner';
import { useUserStore } from '@/store/authStore';

import { resolveGuardRedirect, type GuardArea } from './resolveGuardRedirect';
import { useRouter } from '@/i18n/navigation';

const withReturn = (area: GuardArea, redirectTo: string) => {
  if (redirectTo === ROUTES.login && area === 'main' && !useUserStore.getState().signedOutByUser) {
    return loginPath(`${window.location.pathname}${window.location.search}`);
  }
  if (redirectTo === ROUTES.dashboard && area === 'auth')
    return safeNextPath(new URLSearchParams(window.location.search).get('next')) ?? redirectTo;
  return redirectTo;
};

type RouteGuardProps = {
  area: GuardArea;
  children: ReactNode;
};

export function RouteGuard({ area, children }: RouteGuardProps) {
  const t = useTranslations('common');
  const router = useRouter();
  const { data: me, error, refetch } = useMeQuery();

  const redirectTo = me === undefined ? null : resolveGuardRedirect(area, me);

  useEffect(() => {
    if (redirectTo) router.replace(withReturn(area, redirectTo));
  }, [redirectTo, router, area]);

  if (me === undefined && error)
    return <ErrorState layout="page" error={error} ns="auth" onRetry={() => void refetch()} />;
  if (me === undefined || redirectTo) {
    return <Spinner label={t('state.loading')} layout="page" />;
  }
  return children;
}
