'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useValidateBusinessNumberMutation } from '@/query/company';
import { Button } from '@/shared/ui/Button';
import { AlertModal } from '@/shared/ui/Modal/AlertModal';
import type { StatusTone } from '@/shared/ui/StatusChip';
import { useToastStore } from '@/shared/ui/Toast';

import { businessNumberIssue } from '@/constants/company';
import { normalizeBusinessNumber, type BusinessCheck, type BusinessCheckResult } from '@/schema/company';
import styles from './BusinessNumberCheck.module.css';

type CheckValues = { businessNumber: string; representativeName: string; openingDate: string };

export const BUSINESS_CHECK_TONE = { VERIFIED: 'success', CLOSED: 'danger', MISMATCH: 'danger', ERROR: 'caution' } as const satisfies Record<BusinessCheckResult, StatusTone>;

const keyOf = (v: CheckValues) => [normalizeBusinessNumber(v.businessNumber), v.representativeName.trim(), v.openingDate].join('|');

/** Coordinates business registration verification with the current form values. */
export function useBusinessNumberCheck(values: CheckValues, saved?: CheckValues | null) {
  const { t } = useTranslation('company');
  const showToast = useToastStore((s) => s.show);
  const mutation = useValidateBusinessNumberMutation();
  const [checked, setChecked] = useState<{ key: string; check: BusinessCheck } | null>(null);
  const [alertOpen, setAlertOpen] = useState(false);
  const key = keyOf(values);
  const latestKey = useRef(key);
  useEffect(() => {
    latestKey.current = key;
  }, [key]);
  const current = checked?.key === key ? checked.check : null;
  const unchanged = Boolean(saved) && keyOf(saved as CheckValues) === key;
  const ready = businessNumberIssue(values.businessNumber) === null && Boolean(values.representativeName.trim()) && Boolean(values.openingDate);

  const run = () => {
    mutation.mutate(
      {
        businessNumber: normalizeBusinessNumber(values.businessNumber),
        representativeName: values.representativeName.trim(),
        openingDate: values.openingDate.replace(/-/g, ''),
      },
      {
        onSuccess: (check) => {
          setChecked({ key, check });
          setAlertOpen(check.result !== 'VERIFIED');
          if (check.result === 'VERIFIED' && latestKey.current === key) showToast(t('businessCheck.done'));
        },
        onError: () => {
          setChecked(null);
          setAlertOpen(true);
        },
      },
    );
  };

  return {
    run,
    ready,
    pending: mutation.isPending,
    failed: mutation.isError && !mutation.isPending,
    check: current,
    verified: unchanged || current?.result === 'VERIFIED',
    alertOpen,
    closeAlert: () => setAlertOpen(false),
  };
}

type BusinessNumberCheckProps = {
  state: ReturnType<typeof useBusinessNumberCheck>;
  children: ReactNode;
};

export function BusinessNumberCheck({ state, children }: BusinessNumberCheckProps) {
  const { t } = useTranslation(['company', 'common']);
  const { check } = state;
  const result: BusinessCheckResult | null = state.failed ? 'ERROR' : (check?.result ?? null);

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
      <AlertModal
        open={state.alertOpen && result !== null && result !== 'VERIFIED'}
        onClose={state.closeAlert}
        title={t('businessCheck.alertTitle')}
        confirmLabel={t('action.confirm', { ns: 'common' })}
      >
        {result && t(`businessCheck.message.${result}`)}
      </AlertModal>
    </div>
  );
}
