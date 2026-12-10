import type { ButtonHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterIcon } from '../icons';
import styles from './Button.module.css';

type FilterButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & {
  count?: number;
  showLabel?: boolean;
};

export function FilterButton({ count = 0, disabled = true, showLabel = false, className, ...rest }: FilterButtonProps) {
  const { t } = useTranslation('common');
  const label = count > 0 ? t('filter.labelWithCount', { count }) : t('action.filter');
  if (showLabel) {
    return (
      <button
        type="button"
        className={[styles.button, styles.tertiary, styles.filterLabel, className].filter(Boolean).join(' ')}
        aria-label={label}
        disabled={disabled}
        {...rest}
      >
        <FilterIcon aria-hidden="true" />
        <span>{t('action.filter')}</span>
        {count > 0 && (
          <span className={styles.badgeInline} aria-hidden="true">
            {count}
          </span>
        )}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={[styles.iconButton, className].filter(Boolean).join(' ')}
      aria-label={label}
      title={label}
      disabled={disabled}
      {...rest}
    >
      <FilterIcon aria-hidden="true" />
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}
