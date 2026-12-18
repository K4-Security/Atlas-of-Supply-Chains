import type { ButtonHTMLAttributes } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '.';
import { Icon } from '../Icon';
import styles from './Button.module.css';

type FilterButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & {
  count?: number;
  showLabel?: boolean;
};

export function FilterButton({ count = 0, disabled = true, showLabel = false, className, ...rest }: FilterButtonProps) {
  const t = useTranslations('common');
  const label = count > 0 ? t('filter.labelWithCount', { count }) : t('action.filter');
  if (showLabel) {
    return (
      <Button
        variant="tertiary"
        type="button"
        className={[styles.filterLabel, className].filter(Boolean).join(' ')}
        aria-label={label}
        disabled={disabled}
        {...rest}
      >
        <Icon name="filter" />
        <span>{t('action.filter')}</span>
        {count > 0 && (
          <span className={styles.badgeInline} aria-hidden="true">
            {count}
          </span>
        )}
      </Button>
    );
  }
  return (
    <Button
      variant="unstyled"
      type="button"
      className={[styles.iconButton, className].filter(Boolean).join(' ')}
      aria-label={label}
      title={label}
      disabled={disabled}
      {...rest}
    >
      <Icon name="filter" />
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count}
        </span>
      )}
    </Button>
  );
}
