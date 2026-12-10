'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useCheckVatNumberMutation } from '@/query/company';
import { Button } from '@/shared/ui/Button';
import { AlertModal } from '@/shared/ui/Modal/AlertModal';
import { useToastStore } from '@/shared/ui/Toast';

import { businessNumberIssueFor, normalizeFor } from '@/lib/company/businessNumber';
import type { NumberCheck } from '@/schema/company';
import styles from './BusinessNumberCheck/BusinessNumberCheck.module.css';

/** EU VAT registration validity (VIES). Separate from the Korean business check: nothing is saved and it never blocks */
export function useVatNumberCheck(country: string, value: string) {
  const { t } = useTranslation('company');
  const showToast = useToastStore((s) => s.show);
  const mutation = useCheckVatNumberMutation();
  const [checked, setChecked] = useState<{ key: string; check: NumberCheck } | null>(null);
  const [alertOpen, setAlertOpen] = useState(false);
  const number = normalizeFor(country, value);
  const key = `${country}|${number}`;
  const latestKey = useRef(key);
  useEffect(() => {
    latestKey.current = key;
  }, [key]);

  const run = () => {
    mutation.mutate(
      { country, number },
      {
        onSuccess: (check) => {
          setChecked({ key, check });
          setAlertOpen(check.result !== 'VERIFIED');
          if (check.result === 'VERIFIED' && latestKey.current === key) showToast(t('vatCheck.done'));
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
    ready: Boolean(value.trim()) && businessNumberIssueFor(country, value) === null,
    pending: mutation.isPending,
    result: mutation.isError && !mutation.isPending ? ('UNAVAILABLE' as const) : checked?.key === key ? checked.check.result : null,
    alertOpen,
    closeAlert: () => setAlertOpen(false),
  };
}

export function VatNumberCheck({ state, children }: { state: ReturnType<typeof useVatNumberCheck>; children: ReactNode }) {
  const { t } = useTranslation(['company', 'common']);
  const { result } = state;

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
      <AlertModal
        open={state.alertOpen && result !== null && result !== 'VERIFIED'}
        onClose={state.closeAlert}
        title={t('vatCheck.alertTitle')}
        confirmLabel={t('action.confirm', { ns: 'common' })}
      >
        {result && result !== 'VERIFIED' && t(`vatCheck.message.${result === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'MISMATCH'}`)}
      </AlertModal>
    </div>
  );
}
