'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Modal } from '@/shared/ui/Modal';

import styles from './TermsAgreement.module.css';

const TERMS = ['service', 'privacy'] as const;
type Term = (typeof TERMS)[number];
export type TermsValue = Record<Term, boolean>;

type TermsAgreementProps = {
  value: TermsValue;
  error?: string;
  onChange: (value: TermsValue) => void;
};

export function TermsAgreement({ value, error, onChange }: TermsAgreementProps) {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const headingId = useId();
  const errorId = useId();
  const [viewing, setViewing] = useState<Term | null>(null);
  const agreed = TERMS.filter((term) => value[term]).length;
  const describedBy = error ? errorId : undefined;

  return (
    <section className="u-stack-sm" aria-labelledby={headingId}>
      <h3 id={headingId} className="u-heading">
        {t('terms.title')}
      </h3>
      <Checkbox
        strong
        label={t('terms.agreeAll')}
        checked={agreed === TERMS.length}
        indeterminate={agreed > 0 && agreed < TERMS.length}
        onChange={(e) => onChange({ service: e.target.checked, privacy: e.target.checked })}
      />
      {TERMS.map((term) => (
        <div key={term} className="u-cluster">
          <Checkbox
            label={t(`terms.${term}.agree`)}
            checked={value[term]}
            required
            aria-invalid={error && !value[term] ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ ...value, [term]: e.target.checked })}
          />
          <Button
            variant="link"
            aria-haspopup="dialog"
            aria-label={t(`terms.${term}.view`)}
            onClick={() => setViewing(term)}
          >
            {t('terms.view')}
          </Button>
        </div>
      ))}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing ? t(`terms.${viewing}.title`) : ''}
        closeLabel={tCommon('action.close')}
      >
        {viewing && <div>{t(`terms.${viewing}.body`, { operator: t('terms.operator') })}</div>}
      </Modal>
    </section>
  );
}
