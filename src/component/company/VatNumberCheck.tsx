'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { useCheckVatNumberMutation } from '@/query/company';
import { Button } from '@/shared/ui/Button';

import { normalizeFor } from '@/lib/company/businessNumber';
import { businessNumberMessage, type NumberCheck } from '@/schema/company';
import styles from './BusinessNumberCheck/BusinessNumberCheck.module.css';

/** EU VAT registration validity (VIES). Separate from the Korean business check: nothing is saved and it never blocks */
export function useVatNumberCheck(country: string, value: string) {
  const t = useTranslations('company');
  const tCommon = useTranslations('common');
  const mutation = useCheckVatNumberMutation();
  // check is null when the request itself failed.
  const [checked, setChecked] = useState<{ key: string; check: NumberCheck | null } | null>(null);
  const [issue, setIssue] = useState<{ key: string; message: string } | null>(null);
  const number = normalizeFor(country, value);
  const key = `${country}|${number}`;
  const result = checked?.key === key ? (checked.check ? checked.check.result : ('UNAVAILABLE' as const)) : null;

  const issueText = issue?.key === key ? tCommon(runtimeKey(issue.message)) : undefined;

  const run = () => {
    // The format and check digits are checked only here, so typing never shows them.
    const message = businessNumberMessage(country, value);
    setIssue(message ? { key, message } : null);
    if (message) return;
    mutation.mutate(
      { country, number },
      {
        onSuccess: (check) => setChecked({ key, check }),
        onError: () => setChecked({ key, check: null }),
      },
    );
  };

  return {
    run,
    ready: Boolean(value.trim()),
    pending: mutation.isPending,
    result,
    /** The format error or failed result of the last check, or the form's error while the field is empty. */
    fieldError: (formError: string | undefined) =>
      issueText ??
      (result && result !== 'VERIFIED'
        ? t(`vatCheck.message.${result === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'MISMATCH'}`)
        : undefined) ??
      (value.trim() ? undefined : formError),
  };
}

export function VatNumberCheck({
  state,
  children,
}: {
  state: ReturnType<typeof useVatNumberCheck>;
  children: ReactNode;
}) {
  const t = useTranslations('company');

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        {children}
        <div className={styles.button}>
          <Button variant="secondary" onClick={state.run} disabled={!state.ready || state.pending}>
            {state.pending ? t('vatCheck.checking') : t('vatCheck.run')}
          </Button>
        </div>
      </div>
      <p className={styles.ok} role="status">
        {state.result === 'VERIFIED' ? `\u2713 ${t('vatCheck.done')}` : ''}
      </p>
    </div>
  );
}
