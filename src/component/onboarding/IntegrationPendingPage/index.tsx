'use client';

import { useTranslation } from 'react-i18next';

import { Page } from '@/layout/Page';
import { Alert } from '@/shared/ui/Alert';
import { Card } from '@/shared/ui/Card';

export function IntegrationPendingPage({ view }: { view: 'assets' | 'access' }) {
  const { t } = useTranslation('onboarding', { keyPrefix: 'integration' });

  return (
    <Page title={t(`${view}.title`)} description={t(`${view}.description`)}>
      <Alert>{t('waiting')}</Alert>
      {view === 'assets' ? (
        <p>{t('assets.body')}</p>
      ) : (
        <div className="u-stack">
          {(['request', 'decision', 'reference'] as const).map((step) => (
            <Card key={step} title={t(`${step}.title`)}>
              <p>{t(`${step}.body`)}</p>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
