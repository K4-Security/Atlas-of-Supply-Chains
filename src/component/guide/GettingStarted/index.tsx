'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';

import {
  useGuideSeen,
  useGuideState,
  useLatestSentCompany,
  useTutorialPartner,
  useWaitingReceived,
  type GuideProgress,
} from '@/hooks/guide';
import { useMeQuery } from '@/query/auth';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import { GUIDE_STEPS, type GuideStep } from '@/constants/guide';
import { reopenHints, setGuideSeen } from '@/lib/guide/storage';
import { DESTINATIONS, isAt, stepDestination } from '../destination';
import { focusPageTitle } from '../focusPageTitle';
import { StepHint } from '../StepHint';
import { useEscape } from '../useEscape';
import { useStepBody } from '../useStepBody';
import styles from './GettingStarted.module.css';

/** The getting-started button in the top bar, its dropdown of the steps, and the current step's hint on that step's screen. */
export function GettingStarted() {
  const { data: me } = useMeQuery();
  const userId = me?.user.id;
  if (!userId) return null;
  return <Guide key={userId} userId={userId} />;
}

function Guide({ userId }: { userId: string }) {
  const { progress, retry } = useGuideState();
  // Only a last step finished while the guide was on screen earns the closing panel, not a long-finished account.
  const [lastStep, setLastStep] = useState<GuideStep | null>(null);
  const [finished, setFinished] = useState(false);
  if (progress && progress.step !== lastStep) {
    setLastStep(progress.step);
    setFinished(progress.step === null);
  }
  if (retry) return <GuideFailed retry={retry} />;
  if (progress?.step) return <GuideView userId={userId} progress={progress} step={progress.step} />;
  if (finished) return <GuideDone onClose={() => setFinished(false)} />;
  return null;
}

/** Every step with its state; children are the current step's row. */
function Checklist({ current, children }: { current: number; children?: ReactNode }) {
  const t = useTranslations('common');
  return (
    <ol className={styles.checklist}>
      {GUIDE_STEPS.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'locked';
        return (
          <li
            key={s}
            className={styles.item}
            data-state={state}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {state === 'current' ? (
              children
            ) : (
              <span className={styles.itemRow}>
                <span className={styles.mark} aria-hidden="true">
                  {state === 'done' ? '✓' : i + 1}
                </span>
                <span className={styles.itemText}>
                  {t(`gettingStarted.${s}.short`)}
                  <span className="visually-hidden">{`, ${t(state === 'done' ? 'gettingStarted.stepDoneLabel' : 'gettingStarted.stepLocked')}`}</span>
                </span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Shown once, right after the last step: what happens next. Closing it takes the guide out of the top bar. */
function GuideDone({ onClose }: { onClose: () => void }) {
  const t = useTranslations('common');
  const company = useLatestSentCompany();
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const close = () => {
    const held = panelRef.current?.contains(document.activeElement);
    onClose();
    if (held) focusPageTitle();
  };
  useEscape(true, close);
  return (
    <div className={styles.root}>
      <section ref={panelRef} className={styles.panel} aria-labelledby={titleId}>
        <h2 id={titleId} className={styles.title}>
          {t('gettingStarted.done.title')}
        </h2>
        <Checklist current={GUIDE_STEPS.length} />
        <p className="u-small" role="status">
          {company ? t('gettingStarted.done.body', { company }) : t('gettingStarted.done.bodyAny')}
        </p>
        <div className={styles.actions}>
          <Button size="small" onClick={close}>
            {t('gettingStarted.done.finish')}
          </Button>
        </div>
      </section>
    </div>
  );
}

/** Keeps the guide in the top bar when its progress could not be read, with a way to read it again. */
function GuideFailed({ retry }: { retry: () => void }) {
  const t = useTranslations('common');
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();
  return (
    <div className={styles.root}>
      <Button
        variant="unstyled"
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${t('gettingStarted.title')} ${t('gettingStarted.failed')}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.triggerTitle}>{t('gettingStarted.title')}</span>
        <span className={styles.badge} aria-hidden="true">
          !
        </span>
      </Button>
      {open && (
        <section id={panelId} className={styles.panel} aria-labelledby={titleId}>
          <div className={styles.head}>
            <h2 id={titleId} className={styles.title}>
              {t('gettingStarted.title')}
            </h2>
            <Button
              variant="unstyled"
              type="button"
              className={styles.close}
              aria-label={t('action.close')}
              onClick={() => setOpen(false)}
            >
              <span aria-hidden="true">&times;</span>
            </Button>
          </div>
          <p className="u-small" role="status">
            {t('gettingStarted.failed')}
          </p>
          <div className={styles.actions}>
            <Button variant="secondary" size="small" onClick={retry}>
              {t('action.retry')}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

function GuideView({ userId, progress, step }: { userId: string; progress: GuideProgress; step: GuideStep }) {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const pathname = usePathname();
  const view = useSearchParams().get('view');
  const partnerReady = useTutorialPartner(step === 'connect');
  const body = useStepBody(progress, partnerReady);
  const waiting = useWaitingReceived();
  const seen = useGuideSeen(userId);
  const [asked, setAsked] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const current = GUIDE_STEPS.indexOf(step);
  const count = t('gettingStarted.stepShort', { current: current + 1, total: GUIDE_STEPS.length });
  const dest = stepDestination(progress, partnerReady);
  const here = isAt(dest, pathname, view);
  const hinted = here && dest !== DESTINATIONS.connectionSent;
  const open = asked || (seen !== undefined && seen !== step && !hinted);

  const close = (refocus: boolean) => {
    setAsked(false);
    setGuideSeen(userId, step);
    if (refocus) triggerRef.current?.focus();
  };
  useEscape(open, () => close(true));
  // Choosing the step asks for its hint, even one closed earlier.
  const go = () => {
    reopenHints(userId);
    close(false);
  };

  const row = (
    <>
      <span className={styles.mark} aria-hidden="true">
        {current + 1}
      </span>
      <span className={styles.itemText}>
        <span>{t(`gettingStarted.${step}.short`)}</span>
        {(hinted || !here) && (
          <span className={styles.itemAction}>
            {here ? t('gettingStarted.showHint') : t('gettingStarted.goToStep', { menu: tNav(dest.nav) })}
          </span>
        )}
      </span>
    </>
  );

  return (
    <div className={styles.root}>
      <Button
        variant="unstyled"
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${t('gettingStarted.title')} ${count}`}
        onClick={() => (open ? close(true) : setAsked(true))}
      >
        <span className={styles.triggerTitle}>{t('gettingStarted.title')}</span>
        <span className={styles.badge}>{`${current + 1}/${GUIDE_STEPS.length}`}</span>
      </Button>
      {open && (
        <section id={panelId} className={styles.panel} aria-labelledby={titleId}>
          <div className={styles.head}>
            <h2 id={titleId} className={styles.title}>
              {t('gettingStarted.title')}
            </h2>
            <Button
              variant="unstyled"
              type="button"
              className={styles.close}
              aria-label={t('action.close')}
              onClick={() => close(true)}
            >
              <span aria-hidden="true">&times;</span>
            </Button>
          </div>
          <Checklist current={current}>
            {!here ? (
              <Link href={dest.href} className={styles.itemButton} onClick={go}>
                {row}
              </Link>
            ) : hinted ? (
              <Button variant="unstyled" type="button" className={styles.itemButton} onClick={go}>
                {row}
              </Button>
            ) : (
              <span className={styles.itemRow}>{row}</span>
            )}
          </Checklist>
          <p className="u-small" aria-live="polite">
            {body}
          </p>
          {step === 'request' && waiting > 0 && (
            <div className={styles.aside}>
              <p className="u-small">{t('gettingStarted.request.waiting', { count: waiting })}</p>
              {!isAt(DESTINATIONS.dataReceived, pathname, view) && (
                <ButtonLink size="small" href={DESTINATIONS.dataReceived.href} onClick={() => close(false)}>
                  {t('gettingStarted.request.openReceived')}
                </ButtonLink>
              )}
            </div>
          )}
        </section>
      )}
      {hinted && !open && <StepHint userId={userId} progress={progress} partnerReady={partnerReady} />}
    </div>
  );
}
