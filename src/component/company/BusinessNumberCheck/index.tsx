'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { useValidateBusinessNumberMutation } from '@/query/company';
import { Button } from '@/shared/ui/Button';
import type { StatusTone } from '@/shared/ui/StatusChip';

import {
  businessNumberMessage,
  normalizeBusinessNumber,
  type BusinessCheck,
  type BusinessCheckResult,
} from '@/schema/company';
import styles from './BusinessNumberCheck.module.css';

type CheckValues = { businessNumber: string; representativeName: string; openingDate: string };

export const BUSINESS_CHECK_TONE = {
  VERIFIED: 'success',
  CLOSED: 'danger',
  MISMATCH: 'danger',
  ERROR: 'caution',
} as const satisfies Record<BusinessCheckResult, StatusTone>;

const keyOf = (v: CheckValues) =>
  [normalizeBusinessNumber(v.businessNumber), v.representativeName.trim(), v.openingDate].join('|');

/** Coordinates business registration verification with the current form values. */
export function useBusinessNumberCheck(values: CheckValues, saved?: CheckValues | null) {
  const t = useTranslations('company');
  const tCommon = useTranslations('common');
  const mutation = useValidateBusinessNumberMutation();
  // check is null when the request itself failed; either way the result belongs to the values it was run with.
  const [checked, setChecked] = useState<{ key: string; check: BusinessCheck | null } | null>(null);
  const [issue, setIssue] = useState<{ number: string; message: string } | null>(null);
  const number = normalizeBusinessNumber(values.businessNumber);
  const key = keyOf(values);
  const current = checked?.key === key ? checked.check : null;
  const result: BusinessCheckResult | null = checked?.key === key ? (checked.check?.result ?? 'ERROR') : null;
  const unchanged = Boolean(saved) && keyOf(saved as CheckValues) === key;
  const ready = Boolean(number) && Boolean(values.representativeName.trim()) && Boolean(values.openingDate);
  const issueText = issue?.number === number ? tCommon(runtimeKey(issue.message)) : undefined;

  const run = () => {
    // The format and check digit are checked only here, so typing never shows them.
    const message = businessNumberMessage('KR', values.businessNumber);
    setIssue(message ? { number, message } : null);
    if (message) return;
    mutation.mutate(
      {
        businessNumber: normalizeBusinessNumber(values.businessNumber),
        representativeName: values.representativeName.trim(),
        openingDate: values.openingDate.replace(/-/g, ''),
      },
      {
        onSuccess: (check) => setChecked({ key, check }),
        onError: () => setChecked({ key, check: null }),
      },
    );
  };

  return {
    run,
    ready,
    pending: mutation.isPending,
    check: current,
    /** Verified by a check of the values on screen, as opposed to unchanged saved values. */
    justVerified: result === 'VERIFIED',
    verified: unchanged || result === 'VERIFIED',
    /** The format error or failed result of the last check, or the form's error while the field is empty. */
    fieldError: (formError: string | undefined) =>
      issueText ??
      (result && result !== 'VERIFIED' ? t(`businessCheck.message.${result}`) : undefined) ??
      (number ? undefined : formError),
  };
}

type BusinessNumberCheckProps = {
  state: ReturnType<typeof useBusinessNumberCheck>;
  children: ReactNode;
};

export function BusinessNumberCheck({ state, children }: BusinessNumberCheckProps) {
  const t = useTranslations('company');

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        {children}
        <div className={styles.button}>
          <Button variant="secondary" onClick={state.run} disabled={!state.ready || state.pending}>
            {state.pending ? t('businessCheck.checking') : t('businessCheck.run')}
          </Button>
        </div>
      </div>
      {/* A failed check shows as the field's error; a passed one is announced here, under the same field. */}
      <p className={styles.ok} role="status">
        {state.justVerified ? `\u2713 ${t('businessCheck.done')}` : ''}
      </p>
    </div>
  );
}
