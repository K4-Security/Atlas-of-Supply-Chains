import { fixedT } from '@/i18n/config';

import { Card } from '@/shared/ui/Card';

import { PageView } from './Page/PageView';

type FaqItem = { q: string; a: string };

export function SupportPage() {
  const t = fixedT('nav');
  return (
    <PageView title={t('support')} description={t('support.description', { ns: 'common' })}>
      <Card title={t('support.contactTitle', { ns: 'common' })}>
        <dl className="u-fields">
          <dt>{t('support.email', { ns: 'common' })}</dt>
          <dd>support@example.com</dd>
          <dt>{t('support.hours', { ns: 'common' })}</dt>
          <dd>{t('support.hoursValue', { ns: 'common' })}</dd>
        </dl>
      </Card>
    </PageView>
  );
}

export function FaqPage() {
  const t = fixedT('nav');
  const items = t('faq.items', { ns: 'common', returnObjects: true }) as FaqItem[];
  return (
    <PageView title={t('faq')} description={t('faq.description', { ns: 'common' })}>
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
