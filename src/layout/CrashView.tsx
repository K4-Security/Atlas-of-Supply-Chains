'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Icon } from '@/shared/ui/Icon';
import { StateView } from '@/shared/ui/StateView';

export function CrashView({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('common');
  useEffect(() => console.error(error), [error]);
  return (
    <StateView
      tone="danger"
      layout="page"
      icon={<Icon name="alert" size="xl" />}
      title={t('crash.title')}
      description={t('crash.description')}
      actions={
        <>
          <ButtonLink variant="tertiary" href={ROUTES.dashboard}>
            {t('action.goDashboard')}
          </ButtonLink>
          <Button onClick={retry}>{t('action.retry')}</Button>
        </>
      }
    />
  );
}
