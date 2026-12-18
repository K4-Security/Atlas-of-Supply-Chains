'use client';

import { useEffect, useRef } from 'react';
import { useFormatter, useTranslations } from 'next-intl';

import type { AdminGraph } from '@/lib/admin/graph';
import { useAdminCompanyQuery } from '@/query/admin';
import type { AdminCompanyDetail as Detail } from '@/schema/admin';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { Flag } from '@/shared/ui/Flag';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { Spinner } from '@/shared/ui/Spinner';
import { Table, type TableColumn } from '@/shared/ui/Table';

import styles from './AdminDashboardPage.module.css';

// A long history pages instead of scrolling inside the section.
const PAGE_SIZE = 10;
// Current links first, then pending, then closed ones; newest first within each.
const STATUS_ORDER: readonly Detail['history'][number]['status'][] = [
  'CONNECTED',
  'REQUESTED',
  'REJECTED',
  'DISCONNECTED',
];

type CompanyDetailProps = {
  graph: AdminGraph;
  id: string;
  onSelect: (id: string | null) => void;
};

type HistoryRow = Detail['history'][number];

/** Non-modal drawer with the company selected on the map or in the list; the map stays usable beside it. */
export function CompanyDetail({ graph, id, onSelect }: CompanyDetailProps) {
  const t = useTranslations('admin');
  const format = useFormatter();
  const countryName = useCountryName();
  const detail = useAdminCompanyQuery(id);
  const company = graph.companies.get(id)!;
  const isolated = graph.roles.get(id) === 'ISOLATED';
  const suppliers = graph.suppliersOf.get(id) ?? [];
  const customers = graph.customersOf.get(id) ?? [];
  const date = (at: string | null) => (at ? format.dateTime(new Date(at), { dateStyle: 'medium' }) : '-');
  const disclosure = detail.data?.disclosure ?? company.disclosure;
  const heading = useRef<HTMLHeadingElement>(null);

  // Each newly selected company moves focus to the drawer title, so keyboard users land in it.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [id]);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // A modal dialog on top handles its own Escape.
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      onSelect(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onSelect]);

  const partnerName = (partnerId: string, name: string) => (
    <Button variant="unstyled" type="button" className={styles.linkButton} onClick={() => onSelect(partnerId)}>
      <span className="u-truncate">{name}</span>
    </Button>
  );
  // Only an approved link has a direction on the map; other rows have no relation yet.
  const relation = (partnerId: string) =>
    suppliers.includes(partnerId)
      ? t('panel.relationSUPPLIER')
      : customers.includes(partnerId)
        ? t('panel.relationCUSTOMER')
        : '-';
  // What this company did: sent the request, or how it answered one it received.
  const action = (h: HistoryRow) => t(`panel.action.${h.direction === 'SENT' ? 'SENT' : h.status}`);
  const rows = [...(detail.data?.history ?? [])].sort(
    (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || b.at.localeCompare(a.at),
  );
  const columns: TableColumn<HistoryRow>[] = [
    {
      key: 'name',
      header: t('panel.partner'),
      cell: (h) => (graph.companies.has(h.partnerId) ? partnerName(h.partnerId, h.partnerName) : h.partnerName),
    },
    { key: 'status', header: t('panel.status'), cell: (h) => t(`status.${h.status}`) },
    {
      key: 'relation',
      header: t('panel.relation'),
      cell: (h) => (h.status === 'CONNECTED' ? relation(h.partnerId) : '-'),
    },
    { key: 'direction', header: t('panel.direction'), cell: action, priority: 'low' },
    { key: 'at', header: t('panel.date'), cell: (h) => date(h.at) },
  ];

  return (
    <aside id="admin-detail" className={styles.drawer} aria-labelledby="admin-detail-title">
      <div className={styles.drawerHead}>
        <div>
          <p className={styles.sectionHint}>{t('panel.label')}</p>
          <h2 id="admin-detail-title" ref={heading} tabIndex={-1} className={styles.sectionTitle}>
            {company.name}
          </h2>
        </div>
        <Button
          variant="unstyled"
          type="button"
          className={styles.drawerClose}
          aria-label={t('panel.clear')}
          title={t('panel.clear')}
          onClick={() => onSelect(null)}
        >
          <Icon name="close" />
        </Button>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{t('panel.country')}</dt>
          <dd>
            <Flag code={company.country} /> {countryName(company.country) ?? '-'}
          </dd>
        </div>
        <div>
          <dt>{t('panel.registeredAt')}</dt>
          <dd>{date(company.registeredAt)}</dd>
        </div>
        <div>
          <dt>{t('panel.identifier')}</dt>
          <dd>{detail.data ? t(`identifierStatus.${detail.data.identifierStatus}`) : '-'}</dd>
        </div>
        <div>
          <dt>{t('panel.disclosure')}</dt>
          <dd>{disclosure ? t(`panel.disclosure${disclosure}`) : t('panel.disclosureNone')}</dd>
        </div>
        <div>
          <dt>{t('panel.suppliers')}</dt>
          <dd>{suppliers.length}</dd>
        </div>
        <div>
          <dt>{t('panel.customers')}</dt>
          <dd>{customers.length}</dd>
        </div>
        <div>
          <dt>{t('panel.requestsSent')}</dt>
          <dd>{company.requests.sent}</dd>
        </div>
        <div>
          <dt>{t('panel.requestsReceived')}</dt>
          <dd>{company.requests.received}</dd>
        </div>
        <div>
          <dt>{t('panel.requestsRejected')}</dt>
          <dd>{company.requests.rejected}</dd>
        </div>
      </dl>
      {disclosure === 'DENY' && <p className={styles.notice}>{t('panel.disclosureNote')}</p>}
      {isolated && <p className={styles.notice}>{t('panel.isolatedHint')}</p>}
      <section className="u-stack-sm" aria-labelledby="admin-detail-links">
        <h3 id="admin-detail-links" className={styles.subTitle}>
          {t('panel.history')}
        </h3>
        {detail.isPending ? (
          <Spinner label={t('panel.history')} layout="inline" />
        ) : detail.error ? (
          <p className="u-small u-danger">{t('panel.detailError')}</p>
        ) : (
          <Table<HistoryRow>
            caption={t('panel.history')}
            columns={columns}
            rows={rows}
            getRowKey={(h) => h.connectionId}
            pageSize={PAGE_SIZE}
            numbered={false}
            empty={t('panel.historyEmpty')}
          />
        )}
      </section>
    </aside>
  );
}
