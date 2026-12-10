import Link from 'next/link';
import type { ComponentProps } from 'react';

import { ChevronRightIcon } from '../icons';
import type { ButtonVariant } from '.';
import styles from './Button.module.css';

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
  const classes = [styles.button, styles[variant], fullWidth && styles.full, size !== 'medium' && styles[size], wrap && styles.wrap, arrow && styles.arrow, className]
    .filter(Boolean)
    .join(' ');
  return (
    <Link className={classes} {...rest}>
      {children}
      {arrow && <ChevronRightIcon className={styles.arrowIcon} width={16} height={16} aria-hidden="true" />}
    </Link>
  );
}
