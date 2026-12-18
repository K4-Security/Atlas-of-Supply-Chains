import { useTranslations } from 'next-intl';

import { Card } from '@/shared/ui/Card';

import { PageView } from './Page/PageView';

type FaqItem = { q: string; a: string };

export function SupportPage() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  return (
    <PageView title={t('support')} description={tCommon('support.description')}>
      <Card title={tCommon('support.contactTitle')}>
        <dl className="u-fields">
          <dt>{tCommon('support.email')}</dt>
          <dd>support@example.com</dd>
          <dt>{tCommon('support.hours')}</dt>
          <dd>{tCommon('support.hoursValue')}</dd>
        </dl>
      </Card>
    </PageView>
  );
}

export function FaqPage() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const items = tCommon.raw('faq.items') as FaqItem[];
  return (
    <PageView title={t('faq')} description={tCommon('faq.description')}>
      <Card>
        <div className="u-stack-sm">
          {items.map((item) => (
            <details key={item.q} className="u-box">
              <summary className="u-heading">{item.q}</summary>
              <p className="u-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </Card>
    </PageView>
  );
}
