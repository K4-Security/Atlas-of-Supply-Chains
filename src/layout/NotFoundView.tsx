'use client';

import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { IdentifyIcon } from '@/shared/ui/icons';
import { StateView } from '@/shared/ui/StateView';

export function NotFoundView() {
  const { t } = useTranslation('common');
  const router = useRouter();
  return (
    <StateView
      layout="page"
      icon={<IdentifyIcon width={40} height={40} />}
      title={t('notFound.title')}
      description={t('notFound.description')}
      actions={
        <>
          <Button variant="tertiary" onClick={() => router.back()}>
            {t('action.back')}
          </Button>
          <ButtonLink variant="primary" href={ROUTES.dashboard}>
            {t('action.goDashboard')}
          </ButtonLink>
        </>
      }
    />
  );
}
