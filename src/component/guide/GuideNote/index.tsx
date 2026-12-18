'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { GUIDE_STEPS, type GuideStep } from '@/constants/guide';
import { useGuideState } from '@/hooks/guide';
import styles from './GuideNote.module.css';

/** An instruction inside a dialog, styled like the getting-started guide. It names the step while the user is on it. */
export function GuideNote({ step, children }: { step: GuideStep; children: ReactNode }) {
  const t = useTranslations('common');
  const { progress } = useGuideState();
  return (
    <p className={styles.note}>
      {progress?.step === step && (
        <span className={styles.step}>
          {t('gettingStarted.stepShort', { current: GUIDE_STEPS.indexOf(step) + 1, total: GUIDE_STEPS.length })}
        </span>
      )}
      <span>{children}</span>
    </p>
  );
}
