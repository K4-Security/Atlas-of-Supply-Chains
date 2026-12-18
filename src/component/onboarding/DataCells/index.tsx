'use client';

import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { Button } from '@/shared/ui/Button';
import { Stepper } from '@/shared/ui/Stepper';
import { StatusChip } from '@/shared/ui/StatusChip';

import { CompanyName } from '@/component/company/CompanyName';
import { REQUEST_PROGRESS, requestStage } from '@/constants/onboarding';
import { DATA_STATUS_TONE, REQUEST_STAGE_TONE } from '@/lib/onboarding/tones';
import type { DataItem, DataRequest } from '@/schema/onboarding';
import styles from './DataCells.module.css';

export const progressOf = (req: Pick<DataRequest, 'items'>) => ({
  done: req.items.filter((i) => i.status === 'DONE').length,
  total: req.items.length,
});

export function DataItemName({ item }: { item: { name: string; sampleCode?: string | null } }) {
  const t = useTranslations('onboarding');
  return <>{item.sampleCode ? t(runtimeKey(`sampleItem.${item.sampleCode}`)) : item.name}</>;
}

export function GuideLink({ url, full = false }: { url: string | null; full?: boolean }) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  if (!url) return null;
  return (
    <a
      className={full ? 'u-link u-small u-break' : 'u-link u-small u-truncate'}
      href={url}
      target="_blank"
      rel="noreferrer"
      title={url}
    >
      {t('common.guideLink')}
      <span className="visually-hidden"> ({tCommon('action.newTab')})</span>
    </a>
  );
}

export function DataItemLabel({ item }: { item: { name: string; sampleCode?: string | null; required: boolean } }) {
  const t = useTranslations('onboarding');
  return (
    <span>
      <DataItemName item={item} />
      {item.required && (
        <span className="u-danger">
          <span aria-hidden="true"> *</span>
          <span className="visually-hidden"> ({t('common.required')})</span>
        </span>
      )}
    </span>
  );
}

export function ItemNameCell({ item }: { item: DataItem }) {
  return (
    <span className="u-stack-xs">
      <DataItemLabel item={item} />
      <GuideLink url={item.guideUrl} />
    </span>
  );
}

/** `sent`: the requester's view, where a link counts once it is submitted. */
export function DataStatusCell({ item, sent = false }: { item: DataItem; sent?: boolean }) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  return (
    <span className="u-stack-xs">
      <StatusChip tone={DATA_STATUS_TONE[item.status]}>
        {t(
          sent && (item.status === 'DONE' || item.status === 'MISSING')
            ? `status.sent.${item.status}`
            : `status.data.${item.status}`,
        )}
      </StatusChip>
      {item.status === 'MISMATCH' && item.reason && (
        <span className="u-small u-danger">
          {t.has(runtimeKey(`reason.${item.reason}`))
            ? t(runtimeKey(`reason.${item.reason}`))
            : tCommon('action.reasonUnavailable')}{' '}
          {/* The supplier fixes the link; the requester waits for it. */}
          {t.has(runtimeKey(`reasonFix.${sent ? 'sent' : 'received'}.${item.reason}`))
            ? t(runtimeKey(`reasonFix.${sent ? 'sent' : 'received'}.${item.reason}`))
            : ''}
        </span>
      )}
    </span>
  );
}

/** In a table the link is cut to the column (u-truncate); `full` wraps the whole link instead, for wide places such as a modal. */
export function DataValueCell({ item, full = false }: { item: DataItem; full?: boolean }) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  if (!item.value) return <span className="u-muted">{t('value.none')}</span>;
  return (
    <a
      className={`u-link u-block ${full ? 'u-break' : 'u-truncate'}`}
      href={item.value}
      target="_blank"
      rel="noopener noreferrer"
      title={item.value}
    >
      {item.value}
      <span className="visually-hidden"> ({tCommon('action.newTab')})</span>
    </a>
  );
}

export function DataStageChip({ request }: { request: Pick<DataRequest, 'status' | 'submittedAt'> }) {
  const t = useTranslations('onboarding');
  const stage = requestStage(request);
  return <StatusChip tone={REQUEST_STAGE_TONE[stage]}>{t(`stage.${stage}`)}</StatusChip>;
}

export function DataStageSteps({ request }: { request: Pick<DataRequest, 'status' | 'submittedAt'> }) {
  const t = useTranslations('onboarding');
  const stage = requestStage(request);
  if (stage === 'CANCELLED') return <p className="u-small u-muted">{t('stage.cancelledNote')}</p>;
  return (
    <Stepper
      label={t('stage.label')}
      steps={REQUEST_PROGRESS.map((s) => t(`stage.${s}`))}
      current={(REQUEST_PROGRESS as readonly string[]).indexOf(stage)}
    />
  );
}

export function DetailToggle({ company, open, onClick }: { company: string; open: boolean; onClick: () => void }) {
  const t = useTranslations('onboarding');
  const label = t(open ? 'common.hideItems' : 'common.viewDetail');
  return (
    <Button size="small" variant="secondary" aria-expanded={open} aria-label={`${company} ${label}`} onClick={onClick}>
      {label}
    </Button>
  );
}

const BAR_ORDER = ['DONE', 'VERIFYING', 'MISMATCH'] as const;

export function ItemsSummary({
  request,
  sent = false,
}: {
  request: Pick<DataRequest, 'items'> & { company: { name: string } };
  sent?: boolean;
}) {
  const t = useTranslations('onboarding');
  const { done, total } = progressOf(request);
  const countOf = (status: DataItem['status']) => request.items.filter((i) => i.status === status).length;
  const mismatch = countOf('MISMATCH');
  const doneKey = sent ? 'common.linksSubmitted' : 'common.linksAdded';
  return (
    <span className={styles.cell}>
      <span
        className={styles.bar}
        role="progressbar"
        aria-label={t('common.progressOf', { company: request.company.name })}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={[
          t(doneKey, { done, count: total }),
          mismatch > 0 && t('common.mismatchCount', { count: mismatch }),
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        {BAR_ORDER.map((s) => (
          <span
            key={s}
            className={styles.fill}
            data-status={s}
            style={{ width: `${total ? (countOf(s) / total) * 100 : 0}%` }}
          />
        ))}
      </span>
      <span className={styles.caption}>
        <span>
          {t(doneKey, { done, count: total })}
          {mismatch > 0 && <span className="u-danger"> · {t('common.mismatchCount', { count: mismatch })}</span>}
        </span>
      </span>
    </span>
  );
}

export function RequestCompanyCell({ request }: { request: Pick<DataRequest, 'company'> }) {
  const t = useTranslations('onboarding');
  const { company } = request;
  return (
    <span className={`u-stack-xs ${styles.requestCompany}`}>
      <CompanyName name={company.name} identifierStatus={company.identifierStatus} validity={company.validity} />
      {company.withdrawn && <span className="u-small u-muted">{t('common.withdrawn')}</span>}
    </span>
  );
}
