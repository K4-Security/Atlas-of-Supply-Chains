import type { HTMLAttributes, RefCallback } from 'react';

import type { TableColumn } from './types';
import styles from './Table.module.css';

type TableRowsProps<T> = {
  mobile: boolean;
  caption: string;
  columns: TableColumn<T>[];
  visible: T[];
  getRowKey: (row: T) => string;
  rowProps: (row: T) => HTMLAttributes<HTMLElement> & { ref?: RefCallback<HTMLElement> };
  numbered: boolean;
  numberLabel: string;
  firstNumber: number;
};

const cellClass = (col: Pick<TableColumn<unknown>, 'priority' | 'actions'>) =>
  [col.priority === 'low' && styles.low, col.actions && styles.actionCol].filter(Boolean).join(' ') || undefined;

export function TableRows<T>({
  mobile,
  caption,
  columns,
  visible,
  getRowKey,
  rowProps,
  numbered,
  numberLabel,
  firstNumber,
}: TableRowsProps<T>) {
  return mobile ? (
    <ul className={styles.cards} aria-label={caption}>
      {visible.map((row, i) => (
        <li key={getRowKey(row)} className={styles.card} {...rowProps(row)}>
          <dl className={styles.fields}>
            {numbered && (
              <div className={styles.field}>
                <dt className={styles.fieldLabel}>{numberLabel}</dt>
                <dd className={styles.fieldValue}>{firstNumber + i}</dd>
              </div>
            )}
            {columns.map((col) => (
              <div key={col.key} className={col.actions ? `${styles.field} ${styles.fieldActions}` : styles.field}>
                <dt className={col.actions ? 'visually-hidden' : styles.fieldLabel}>{col.header}</dt>
                <dd className={col.actions ? `${styles.fieldValue} ${styles.actions}` : styles.fieldValue}>
                  {col.cell(row)}
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  ) : (
    <div className={styles.scroll} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {numbered && (
              <th scope="col" className={styles.numberCol}>
                {numberLabel}
              </th>
            )}
            {columns.map((col) => (
              <th key={col.key} scope="col" className={cellClass(col)}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, i) => (
            <tr key={getRowKey(row)} {...rowProps(row)}>
              {numbered && <td className={styles.numberCol}>{firstNumber + i}</td>}
              {columns.map((col) => (
                <td key={col.key} className={cellClass(col)}>
                  {col.actions ? (
                    <div className={styles.actions}>{col.cell(row)}</div>
                  ) : col.truncate ? (
                    <div className={styles.truncated + ' u-preview-title'}>{col.cell(row)}</div>
                  ) : (
                    col.cell(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
