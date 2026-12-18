'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useGuideState } from '@/hooks/guide';
import { useMeQuery } from '@/query/auth';
import { onHelpOpen } from '@/shared/lib/helpPanel';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { useToastStore } from '@/shared/ui/Toast';

import { resetGuide } from '@/lib/guide/storage';
import styles from './HelpDrawer.module.css';
import { usePathname } from '@/i18n/navigation';

type FaqGroup = { title: string; items: { q: string; a: string }[] };

const SUPPORT_EMAIL = 'support@example.com';

/** The same help on every screen: reopen the guide, common questions by topic, and how to reach support. */
export function HelpDrawer() {
  const t = useTranslations('common');
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { data: me } = useMeQuery();
  const showToast = useToastStore((s) => s.show);
  useEffect(() => onHelpOpen(() => setOpen(true)), []);
  const groups = t.raw('help.faq') as FaqGroup[];
  const userId = me?.user.id;
  const guideOpen = Boolean(useGuideState().progress?.step);

  const showGuide = () => {
    if (!userId) return;
    resetGuide(userId);
    setOpen(false);
  };

  const copyDetails = async () => {
    const details = [`Page: ${pathname}`, me ? `Company: ${me.company.name}` : null].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(details);
      showToast(t('help.contact.copied'));
    } catch {
      showToast(t('help.contact.copyFailed'), 'danger');
    }
  };

  return (
    <Modal open={open} onClose={() => setOpen(false)} title={t('help.title')} size="drawer">
      <div className={styles.body}>
        <section className={styles.section} aria-labelledby="help-guide">
          <h3 id="help-guide" className={styles.heading}>
            {t('gettingStarted.title')}
          </h3>
          <p>{t('help.guide.body')}</p>
          <div>
            <Button variant="secondary" size="small" onClick={showGuide} disabled={!guideOpen}>
              {t('help.guide.action')}
            </Button>
          </div>
        </section>
        {groups.map((group) => (
          <section key={group.title} className={styles.section} aria-label={group.title}>
            <h3 className={styles.heading}>{group.title}</h3>
            {group.items.map((item) => (
              <details key={item.q} className={styles.item}>
                <summary className={styles.question}>{item.q}</summary>
                <p className={styles.answer}>{item.a}</p>
              </details>
            ))}
          </section>
        ))}
        <section className={styles.section} aria-labelledby="help-contact">
          <h3 id="help-contact" className={styles.heading}>
            {t('help.contact.title')}
          </h3>
          <p>{t('help.contact.body')}</p>
          <dl className="u-fields">
            <dt>{t('support.email')}</dt>
            <dd>
              <a className="u-link" href={`mailto:${SUPPORT_EMAIL}`}>
                {SUPPORT_EMAIL}
              </a>
            </dd>
            <dt>{t('support.hours')}</dt>
            <dd>{t('support.hoursValue')}</dd>
          </dl>
          <div>
            <Button variant="secondary" size="small" onClick={copyDetails}>
              {t('help.contact.copy')}
            </Button>
          </div>
        </section>
      </div>
    </Modal>
  );
}
