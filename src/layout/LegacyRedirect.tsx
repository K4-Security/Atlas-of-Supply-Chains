'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

import { Spinner } from '@/shared/ui/Spinner';
import { useRouter } from '@/i18n/navigation';

/** Redirects legacy links while preserving incoming query values and destination-specific defaults. */
export function LegacyRedirect({ to, params = {} }: { to: string; params?: Record<string, string> }) {
  const t = useTranslations('common');
  const search = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    const [path, own = ''] = to.split('?');
    const next = new URLSearchParams(own);
    for (const [key, value] of search) next.set(key, value);
    for (const [key, value] of Object.entries(params)) next.set(key, value);
    const qs = next.toString();
    router.replace(`${path}${qs ? `?${qs}` : ''}`);
  }, [params, router, search, to]);
  return <Spinner label={t('state.loading')} />;
}
