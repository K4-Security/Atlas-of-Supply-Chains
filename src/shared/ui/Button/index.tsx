'use client';

import { useCallback, useEffect, useId, useRef, useState, type ComponentPropsWithRef, type MouseEvent } from 'react';

import styles from './Button.module.css';

type NativeButtonProps = ComponentPropsWithRef<'button'>;

type ButtonProps = NativeButtonProps & {
  variant?: ButtonVariant | 'unstyled';
  fullWidth?: boolean;
  size?: 'small' | 'medium' | 'large';
  wrap?: boolean;
  disabledReason?: string | null;
};

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'ghost' | 'link';

export function Button({
  variant = 'primary',
  fullWidth = false,
  size = 'medium',
  wrap = false,
  type = 'button',
  className,
  disabledReason,
  disabled,
  ...rest
}: ButtonProps) {
  const classes =
    variant === 'unstyled'
      ? className
      : [
          styles.button,
          styles[variant],
          fullWidth && styles.full,
          size !== 'medium' && styles[size],
          wrap && styles.wrap,
          className,
        ]
          .filter(Boolean)
          .join(' ');
  if (disabledReason && !disabled) {
    return (
      <ReasonButton
        {...rest}
        type={type}
        className={classes}
        reason={disabledReason}
        fullWidth={variant !== 'unstyled' && fullWidth}
      />
    );
  }
  return <button type={type} className={classes} disabled={disabled} {...rest} />;
}

const TIP_GAP = 8;

function ReasonButton({
  reason,
  fullWidth,
  onClick,
  ...rest
}: NativeButtonProps & { reason: string; fullWidth: boolean }) {
  void onClick;
  const tipId = useId();
  const tipRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);

  const place = useCallback(() => {
    const tip = tipRef.current;
    const anchor = wrapRef.current?.getBoundingClientRect();
    if (!tip || !anchor) return;
    if (!tip.matches(':popover-open')) tip.showPopover();
    const { width, height } = tip.getBoundingClientRect();
    const top = anchor.top - TIP_GAP - height < TIP_GAP ? anchor.bottom + TIP_GAP : anchor.top - TIP_GAP - height;
    const left = Math.min(Math.max(TIP_GAP, anchor.right - width), window.innerWidth - width - TIP_GAP);
    tip.style.top = `${top}px`;
    tip.style.left = `${left}px`;
  }, []);
  useEffect(() => {
    const tip = tipRef.current;
    if (!shown || !tip) return;
    place();
    const hide = () => setShown(false);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      if (tip.matches(':popover-open')) tip.hidePopover();
    };
  }, [shown, place]);

  return (
    <span
      ref={wrapRef}
      className={fullWidth ? `${styles.reasonWrap} ${styles.full}` : styles.reasonWrap}
      onMouseEnter={() => setShown(true)}
      onMouseLeave={() => setShown(false)}
    >
      <button
        {...rest}
        aria-disabled="true"
        aria-describedby={[rest['aria-describedby'], tipId].filter(Boolean).join(' ')}
        data-disabled=""
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          e.preventDefault();
          setShown(true);
        }}
        onFocus={() => setShown(true)}
        onBlur={() => setShown(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && shown) {
            e.preventDefault();
            e.stopPropagation();
            setShown(false);
          }
        }}
      />
      <span ref={tipRef} id={tipId} role="tooltip" popover="manual" className={styles.reasonTip}>
        {reason}
      </span>
    </span>
  );
}
