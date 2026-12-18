'use client';

import { useTranslations } from 'next-intl';

import styles from './Skeleton.module.css';

type SkeletonProps =
  | { variant: 'table'; rows?: number; columns?: number }
  | { variant: 'fields'; rows?: number }
  | { variant: 'block'; height?: number };

/** Reserves space for loading content and exposes a single loading status to assistive technology. */
export function Skeleton(props: SkeletonProps) {
  const t = useTranslations('common');
  return (
    <div role="status" aria-busy="true" className={styles.wrap}>
      <span className="visually-hidden">{t('state.loading')}</span>
      <div aria-hidden="true">
        {props.variant === 'table' ? (
          <TableShape rows={props.rows ?? 5} columns={props.columns ?? 4} />
        ) : props.variant === 'fields' ? (
          <FieldsShape rows={props.rows ?? 4} />
        ) : (
          <div className={styles.bar} style={{ height: props.height ?? 160 }} />
        )}
      </div>
    </div>
  );
}

function TableShape({ rows, columns }: { rows: number; columns: number }) {
  const cells = Array.from({ length: columns });
  return (
    <div className={styles.table}>
      <div
        className={`${styles.row} ${styles.head}`}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {cells.map((_, i) => (
          <span key={i} className={styles.bar} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={styles.row} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {cells.map((_, i) => (
            <span key={i} className={styles.bar} style={{ width: `${60 + ((r * 7 + i * 13) % 35)}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function FieldsShape({ rows }: { rows: number }) {
  return (
    <div className={styles.fields}>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={styles.field}>
          <span className={styles.bar} />
          <span className={styles.bar} style={{ width: `${45 + ((r * 17) % 40)}%` }} />
        </div>
      ))}
    </div>
  );
}
