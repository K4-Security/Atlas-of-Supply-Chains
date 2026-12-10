'use client';

import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useMeQuery } from '@/query/auth';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import { AccountMenu } from './AccountMenu';

export function IntroAccount() {
  const { t } = useTranslation('auth');
  const { data: me } = useMeQuery();
  if (me) return <AccountMenu />;
  return <ButtonLink href={ROUTES.login}>{t('login.title')}</ButtonLink>;
}
