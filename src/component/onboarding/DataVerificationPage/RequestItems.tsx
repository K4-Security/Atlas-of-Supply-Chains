import { useTranslations } from 'next-intl';

import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Table } from '@/shared/ui/Table';

import { useDemoMessage } from '@/hooks/demoMessage';
import type { DataItem, DataRequest } from '@/schema/onboarding';
import { DataGuideLink } from '../DataGuideLink';
import { ReturnedNote } from '../ReturnedNote';
import { RequesterExtensionPanel } from '../Extension';
import { DataStageSteps, DataStatusCell, DataValueCell, ItemNameCell } from '../DataCells';

export function RequestItems({
  request: selected,
  highlightKey,
}: {
  request: DataRequest;
  highlightKey: string | null;
}) {
  const t = useTranslations('onboarding');
  const formatDate = useFormatDate();
  const demoMessage = useDemoMessage();
  return (
    <div className="u-stack">
      <DataStageSteps request={selected} />
      {selected.message && <p className="u-small u-muted">{demoMessage(selected.message)}</p>}
      {selected.status === 'OPEN' && selected.submittedAt && (
        <p className="u-notice u-small">
          {t('verification.submittedNote', {
            company: selected.company.name,
            date: formatDate(selected.submittedAt, true),
          })}
        </p>
      )}
      <ReturnedNote request={selected} />
      {selected.status === 'OPEN' && (
        <div className="u-stack-xs">
          <p className="u-text">
            {t(
              `verification.guide.${selected.submittedAt ? 'submitted' : selected.returned ? 'returned' : 'requested'}`,
            )}
          </p>
          <DataGuideLink />
        </div>
      )}
      <RequesterExtensionPanel request={selected} />
      <Table<DataItem>
        caption={t('verification.itemsTitle')}
        rows={selected.items}
        numbered
        getRowKey={(i) => i.id}
        highlightKey={highlightKey}
        columns={[
          { key: 'item', header: t('verification.itemCol.item'), cell: (i) => <ItemNameCell item={i} /> },
          { key: 'value', header: t('submission.itemCol.value'), cell: (i) => <DataValueCell item={i} /> },
          { key: 'result', header: t('verification.itemCol.result'), cell: (i) => <DataStatusCell item={i} sent /> },
          {
            key: 'updatedAt',
            header: t('common.updatedAt'),
            cell: (i) => (
              <span className="u-stack-xs">
                <span>{i.updatedAt ? formatDate(i.updatedAt, true) : '—'}</span>
                {i.resubmissionCount > 0 && (
                  <span className="u-small u-muted">{t('common.resubmitted', { count: i.resubmissionCount })}</span>
                )}
              </span>
            ),
            priority: 'low',
          },
        ]}
      />
    </div>
  );
}
