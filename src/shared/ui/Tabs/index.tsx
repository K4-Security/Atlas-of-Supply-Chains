'use client';

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

import { Button } from '../Button';
import styles from './Tabs.module.css';

export type TabItem<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

type TabsProps<T extends string> = {
  label: string;
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  actions?: ReactNode;
  children: ReactNode;
  variant?: 'line' | 'segmented';
  lead?: ReactNode;
};

export function Tabs<T extends string>({
  label,
  items,
  value,
  onChange,
  actions,
  children,
  variant = 'line',
  lead,
}: TabsProps<T>) {
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const tabId = (v: T) => `${baseId}-tab-${v}`;
  const panelId = `${baseId}-panel`;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex((i) => i.value === value);
    const next =
      e.key === 'ArrowRight'
        ? (index + 1) % items.length
        : e.key === 'ArrowLeft'
          ? (index - 1 + items.length) % items.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    onChange(items[next].value);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div className="u-stack">
      <div className={styles.bar} data-variant={variant}>
        {lead && <div className={styles.lead}>{lead}</div>}
        <div ref={listRef} role="tablist" aria-label={label} className={styles.list} onKeyDown={onKeyDown}>
          {items.map((item) => {
            const selected = item.value === value;
            return (
              <Button
                variant="unstyled"
                key={item.value}
                id={tabId(item.value)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                className={styles.tab}
                onClick={() => onChange(item.value)}
              >
                {item.label}
                {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
              </Button>
            );
          })}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      <div id={panelId} role="tabpanel" aria-labelledby={tabId(value)} tabIndex={0} className={styles.panel}>
        {children}
      </div>
    </div>
  );
}
