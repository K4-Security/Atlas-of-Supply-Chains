import type { ComponentProps } from 'react';

import { Icon } from '../Icon';
import type { ButtonVariant } from '.';
import styles from './Button.module.css';
import { Link } from '@/i18n/navigation';

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  size?: 'small' | 'medium' | 'large';
  wrap?: boolean;
  arrow?: boolean;
};

export function ButtonLink({
  variant = 'secondary',
  fullWidth = false,
  size = 'medium',
  wrap = false,
  arrow = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const classes = [
    styles.button,
    styles[variant],
    fullWidth && styles.full,
    size !== 'medium' && styles[size],
    wrap && styles.wrap,
    arrow && styles.arrow,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Link className={classes} {...rest}>
      {children}
      {arrow && <Icon name="chevronRight" size="sm" className={styles.arrowIcon} />}
    </Link>
  );
}
