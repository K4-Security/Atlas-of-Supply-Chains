'use client';

import { useTranslations } from 'next-intl';

import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { StatusChip } from '@/shared/ui/StatusChip';

import { useDemoMessage } from '@/hooks/demoMessage';
import type { DataRequest } from '@/schema/onboarding';
import styles from './Extension.module.css';
import { RequesterExtension } from './ExtensionActions';

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export function DueCell({ request }: { request: DataRequest }) {
  const t = useTranslations('onboarding');
  const formatDate = useFormatDate();
  const ext = request.extension;
  return (
    <span className="u-stack-xs">
      <span>{formatDate(request.dueDate)}</span>
      {ext && (
        <span
          className={`u-small ${styles.short} ${ext.status === 'REJECTED' ? 'u-danger' : ext.status === 'APPROVED' || ext.status === 'CLOSED' ? 'u-muted' : 'u-warning'}`}
        >
          {t(`extension.short.${ext.status}`, { date: formatDate(ext.until) })}
        </span>
      )}
    </span>
  );
}

export function RequesterExtensionPanel({ request }: { request: DataRequest }) {
  const t = useTranslations('onboarding');
  const formatDate = useFormatDate();
  const demoMessage = useDemoMessage();
  const ext = request.extension;
  if (!ext) return null;
  if (request.status !== 'OPEN' || ext.status !== 'REQUESTED') return <ExtensionNote request={request} />;
  return (
    <div className={styles.panel} role="group" aria-label={t('extension.panelTitle')}>
      <div className="u-stack-xs">
        <span className="u-cluster">
          <strong>{t('extension.panelTitle')}</strong>
          <StatusChip tone="pending">
            {t('extension.added', { count: daysBetween(request.dueDate, ext.until) })}
          </StatusChip>
        </span>
        <dl className={styles.details}>
          <dt>{t('submission.requestCol.due')}</dt>
          <dd>
            {formatDate(request.dueDate)} → <strong>{formatDate(ext.until)}</strong>
          </dd>
          <dt>{t('extension.reasonLabel')}</dt>
          <dd>{demoMessage(ext.reason)}</dd>
        </dl>
      </div>
      <div className={styles.actions}>
        <RequesterExtension request={request} />
      </div>
    </div>
  );
}

export function ExtensionNote({ request }: { request: Pick<DataRequest, 'extension'> }) {
  const t = useTranslations('onboarding');
  const formatDate = useFormatDate();
  const demoMessage = useDemoMessage();
  const ext = request.extension;
  if (!ext) return null;
  return (
    <p className={ext.status === 'REQUESTED' ? 'u-notice u-notice-warning' : 'u-small u-muted'}>
      {t(`extension.note.${ext.status}`, {
        until: formatDate(ext.until),
        date: formatDate(ext.decidedAt ?? ext.requestedAt),
      })}{' '}
      · {t('extension.reasonLabel')}: {demoMessage(ext.reason)}
      {ext.rejectReason ? ` · ${t('extension.rejectReasonLabel')}: ${ext.rejectReason}` : ''}
    </p>
  );
}

export { SupplierExtension } from './ExtensionActions';
