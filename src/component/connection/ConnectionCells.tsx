'use client';

import { useTranslations } from 'next-intl';

import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Button } from '@/shared/ui/Button';
import { StatusChip } from '@/shared/ui/StatusChip';
import { useConnectionReviewStore } from '@/store/connectionStore';
import { CompanyName } from '@/component/company/CompanyName';

import { useDemoMessage } from '@/hooks/demoMessage';
import { supplyStatusPresentation } from '@/lib/connection/tones';
import type { CompanyRef, ConnectionRow } from '@/schema/connection';
import { guideTarget } from '@/lib/guide/target';

export function CompanyCell({ company }: { company: CompanyRef }) {
  return <CompanyName name={company.name} identifierStatus={company.identifierStatus} validity={company.validity} />;
}

export function ContentCell({ row }: { row: ConnectionRow }) {
  const t = useTranslations('connection');
  const demoMessage = useDemoMessage();
  const message = demoMessage(row.message);
  const firstLine = message?.split('\n')[0] ?? t('detail.noMessage');
  const type = row.type
    ? `${t(`type.${row.type}`)}${row.type === 'OTHER' && row.otherType ? ` · ${row.otherType}` : ''}`
    : null;
  return (
    <span className="u-stack-xs">
      {type && <span className="u-small">{type}</span>}
      <span className="u-muted u-truncate" title={message ?? undefined}>
        {firstLine}
      </span>
    </span>
  );
}

export function ReviewButton({ row }: { row: ConnectionRow }) {
  const t = useTranslations('connection');
  const show = useConnectionReviewStore((s) => s.show);
  return (
    <Button
      size="small"
      variant="secondary"
      aria-label={`${row.company.name} ${t('review.open')}`}
      onClick={() => show(row.id)}
      {...guideTarget('review-connection')}
    >
      {t('review.open')}
    </Button>
  );
}

export function StatusCell({ row }: { row: ConnectionRow }) {
  const t = useTranslations('connection');
  const status = supplyStatusPresentation(row.status, Boolean(row.disconnected));
  return (
    <span className="u-inline">
      <StatusChip tone={status.tone}>{t(status.label)}</StatusChip>
    </span>
  );
}

// Sent tab: the status chip with what happened under it. Only a request for more information is called out,
// because the sender can act on it (Revise in the details); the reason itself stays in the details.
export function SentStatusCell({ row }: { row: ConnectionRow }) {
  const t = useTranslations('connection');
  const formatDate = useFormatDate();
  const decided = row.decidedAt ? formatDate(row.decidedAt) : null;
  let note: { text: string; callout?: boolean } | null = null;
  if (row.disconnected) {
    note = {
      text: t(row.disconnected.byUs ? 'result.byUs' : 'result.byThem', { date: formatDate(row.disconnected.at) }),
    };
  } else if (row.status === 'REJECTED' && row.decision?.kind === 'NEEDS_INFO') {
    note = { text: t('result.changesRequested', { date: decided ?? '' }), callout: true };
  } else if (decided && (row.status === 'CONNECTED' || row.status === 'REJECTED')) {
    note = { text: decided };
  }
  return (
    <span className="u-stack-xs">
      <StatusCell row={row} />
      {note && <span className={note.callout ? 'u-small' : 'u-small u-muted'}>{note.text}</span>}
    </span>
  );
}
