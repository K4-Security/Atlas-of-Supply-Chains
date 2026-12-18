'use client';

import { useFormatter, useTranslations } from 'next-intl';

import type { AdminGraph } from '@/lib/admin/graph';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { Flag } from '@/shared/ui/Flag';
import { Table, type TableColumn } from '@/shared/ui/Table';

import { Button } from '@/shared/ui/Button';
import styles from './AdminDashboardPage.module.css';

const PAGE_SIZE = 10;

type CompanyTableProps = {
  graph: AdminGraph;
  ids: string[];
  caption: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/** Lists the companies the map shows; it is also the keyboard and screen reader path to the map. */
export function CompanyTable({ graph, ids, caption, selectedId, onSelect }: CompanyTableProps) {
  const t = useTranslations('admin');
  const countryName = useCountryName();

  const format = useFormatter();
  // An unconnected company has no suppliers or customers; a dash marks it apart from a real count.
  const count = (ids: string[] | undefined, id: string) =>
    graph.roles.get(id) === 'ISOLATED' ? '-' : (ids?.length ?? 0);

  const columns: TableColumn<string>[] = [
    {
      key: 'name',
      header: t('list.name'),
      cell: (id) => (
        <Button
          variant="unstyled"
          type="button"
          className={styles.linkButton}
          title={graph.companies.get(id)!.name}
          onClick={() => onSelect(id)}
        >
          <span className="u-truncate">{graph.companies.get(id)!.name}</span>
        </Button>
      ),
    },
    {
      key: 'country',
      header: t('list.country'),
      cell: (id) => {
        const country = graph.companies.get(id)!.country;
        return (
          <>
            <Flag code={country} /> {countryName(country) ?? '-'}
          </>
        );
      },
    },
    { key: 'suppliers', header: t('list.suppliers'), cell: (id) => count(graph.suppliersOf.get(id), id) },
    { key: 'customers', header: t('list.customers'), cell: (id) => count(graph.customersOf.get(id), id) },
    {
      key: 'pending',
      header: t('list.pending'),
      cell: (id) => {
        const r = graph.companies.get(id)!.requests;
        return r.sent + r.received;
      },
    },
    {
      key: 'registeredAt',
      header: t('list.registeredAt'),
      cell: (id) => {
        const at = graph.companies.get(id)!.registeredAt;
        return at ? format.dateTime(new Date(at), { dateStyle: 'medium' }) : '-';
      },
      priority: 'low',
    },
  ];

  // highlightKey opens the page that lists the company picked in the search or on the map.
  return (
    <Table<string>
      caption={caption}
      columns={columns}
      rows={ids}
      getRowKey={(id) => id}
      pageSize={PAGE_SIZE}
      numbered={false}
      highlightKey={selectedId}
      empty={t('list.empty')}
    />
  );
}
