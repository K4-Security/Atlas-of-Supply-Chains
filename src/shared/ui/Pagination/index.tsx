'use client';

import { useTranslations } from 'next-intl';

import { Button } from '../Button';
import styles from './Pagination.module.css';

type PaginationProps = {
  /** Zero-based page shown now. */
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
  /** Names the navigation landmark, e.g. "Companies pages". */
  label: string;
};

// Pages beyond this distance from the current one collapse into an ellipsis; the first and last always show.
const SPAN = 2;

/** Numbered page navigation with previous and next buttons; renders nothing for a single page. */
export function Pagination({ page, pageCount, onPage, label }: PaginationProps) {
  const t = useTranslations('common');
  if (pageCount <= 1) return null;
  return (
    <nav className={styles.pager} aria-label={label}>
      <Button
        variant="unstyled"
        type="button"
        disabled={page === 0}
        onClick={() => onPage(page - 1)}
        aria-label={t('table.prev')}
      >
        ‹
      </Button>
      {Array.from({ length: pageCount }, (_, i) => i)
        .filter((i) => i === 0 || i === pageCount - 1 || Math.abs(i - page) <= SPAN)
        .map((i, idx, list) => (
          <span key={i} className="u-inline">
            {idx > 0 && list[idx - 1] !== i - 1 && <span aria-hidden="true">…</span>}
            <Button
              variant="unstyled"
              type="button"
              aria-current={i === page ? 'page' : undefined}
              onClick={() => onPage(i)}
            >
              {i + 1}
            </Button>
          </span>
        ))}
      <Button
        variant="unstyled"
        type="button"
        disabled={page >= pageCount - 1}
        onClick={() => onPage(page + 1)}
        aria-label={t('table.next')}
      >
        ›
      </Button>
    </nav>
  );
}
