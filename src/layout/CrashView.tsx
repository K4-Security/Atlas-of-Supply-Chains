'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { AlertIcon } from '@/shared/ui/icons';
import { StateView } from '@/shared/ui/StateView';

export function CrashView({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useTranslation('common');
  useEffect(() => console.error(error), [error]);
  return (
    <StateView
      tone="danger"
      layout="page"
      icon={<AlertIcon width={40} height={40} />}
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
