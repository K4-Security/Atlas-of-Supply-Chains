'use client';

import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { useIdentifierResultQuery } from '@/query/identifier';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { isGone } from '@/shared/lib/errorCause';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateView } from '@/shared/ui/StateView';
import { StatusChip } from '@/shared/ui/StatusChip';
import { Table } from '@/shared/ui/Table';

import type { IdentifierItemResult, IdentifierRunStatus } from '@/constants/identifier';
import { IDENTIFIER_RUN_TONE } from '@/lib/identifier/tones';
import type { IdentifierRun } from '@/schema/identifier';

const RUN_LABEL = { VERIFYING: 'VERIFYING', VERIFIED: 'PASSED', FAILED: 'FAILED' } as const satisfies Record<
  IdentifierRunStatus,
  IdentifierItemResult
>;
// Ten runs per page, so a long history stays short inside its modal.
const HISTORY_PAGE_SIZE = 10;

export function IdentifierHistoryTable({ highlightKey }: { highlightKey?: string | null }) {
  const t = useTranslations('identifier');
  const formatDate = useFormatDate();
  const identifiers = useIdentifierResultQuery();

  if (!identifiers.data || isGone(identifiers.error))
    return (
      <QueryState query={identifiers} ns="identifier" skeleton={<Skeleton variant="table" rows={3} columns={4} />}>
        {() => null}
      </QueryState>
    );

  return (
    <Table<IdentifierRun>
      caption={t('page.historyTitle')}
      rows={identifiers.data.history}
      getRowKey={(r) => r.id}
      highlightKey={highlightKey}
      numbered
      pageSize={HISTORY_PAGE_SIZE}
      empty={<StateView title={t('history.empty')} description={t('history.emptyHint')} />}
      columns={[
        { key: 'requestedAt', header: t('history.col.requestedAt'), cell: (r) => formatDate(r.requestedAt, true) },
        {
          key: 'trigger',
          header: t('history.col.trigger'),
          cell: (r) => t(`history.trigger.${r.trigger}`),
        },
        {
          key: 'items',
          header: t('history.col.items'),
          cell: (r) => (r.items.length ? r.items.map((i) => t(`item.${i}`)).join(', ') : '—'),
        },
        {
          key: 'result',
          header: t('history.col.result'),
          cell: (r) => (
            <span className="u-stack-xs">
              <StatusChip tone={IDENTIFIER_RUN_TONE[r.status]}>{t(`status.item.${RUN_LABEL[r.status]}`)}</StatusChip>
              {r.failed.map((f) => (
                <span key={f.item} className="u-small u-danger">
                  {t(`item.${f.item}`)} ·{' '}
                  {t.has(runtimeKey(`reason.${f.reason}`)) ? t(runtimeKey(`reason.${f.reason}`)) : t('reason.UNKNOWN')}
                </span>
              ))}
            </span>
          ),
        },
      ]}
    />
  );
}
