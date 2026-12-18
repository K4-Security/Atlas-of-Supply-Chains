'use client';

import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { useMeQuery } from '@/query/auth';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import { AccountMenu } from './AccountMenu';

export function IntroAccount() {
  const t = useTranslations('auth');
  const { data: me } = useMeQuery();
  if (me) return <AccountMenu />;
  return <ButtonLink href={ROUTES.login}>{t('login.title')}</ButtonLink>;
}
