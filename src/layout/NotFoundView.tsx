'use client';

import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Icon } from '@/shared/ui/Icon';
import { StateView } from '@/shared/ui/StateView';
import { useRouter } from '@/i18n/navigation';

export function NotFoundView() {
  const t = useTranslations('common');
  const router = useRouter();
  return (
    <StateView
      layout="page"
      icon={<Icon name="identify" size="xl" />}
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
