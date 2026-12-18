'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { isComposingKey } from '@/shared/lib/ime';

import { Flag } from '../Flag';
import { ScrollFade } from '../ScrollFade';
import { FormField } from '../FormField';
import fieldStyles from '../FormField/FormField.module.css';
import type { SelectOption } from '../Select';
import styles from './Combobox.module.css';

const SEARCH_DELAY = 300;
const LOAD_AHEAD_PX = 48;

/** Options that a server searches and pages. `term` is the term the current options answer. */
export type ComboboxSearch = {
  term: string;
  /** Must keep its identity between renders, because a new function restarts the typing delay. */
  onSearch: (term: string) => void;
  pending: boolean;
  pendingLabel: string;
  error?: string;
  /** The chosen option, kept here because it may not be on the loaded pages. */
  selected?: SelectOption | null;
  hasMore: boolean;
  onMore: () => void;
};

type ComboboxProps = {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  placeholder?: string;
  noResultLabel: string;
  hint?: string;
  error?: string;
  required?: boolean;
  requiredLabel?: string;
  autoComplete?: string;
  disabled?: boolean;
  hideLabel?: boolean;
  renderOptionLabel?: (option: SelectOption) => ReactNode;
  search?: ComboboxSearch;
};

/** Presents searchable options with keyboard navigation and reports the selected value to the caller. */
export function Combobox({
  label,
  options,
  value,
  onChange,
  onBlur,
  name,
  placeholder,
  noResultLabel,
  hint,
  error,
  required,
  requiredLabel,
  autoComplete = 'off',
  disabled,
  hideLabel,
  renderOptionLabel,
  search,
}: ComboboxProps) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const selected =
    options.find((o) => o.value === value) ?? (search?.selected?.value === value ? search.selected : undefined);
  const selectedLabel = selected?.label ?? '';
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [composing, setComposing] = useState(false);
  const hasDescriptions = options.some((option) => Boolean(option.description));
  const flag = query === null ? selected?.flag : undefined;

  const keyword = (query ?? '').trim().toLowerCase();
  const term = (query ?? '').trim();
  // Options for an earlier term are hidden, so Enter cannot choose a company the typed term does not match.
  const waiting = Boolean(search && (search.pending || search.term !== term));
  const filtered = search
    ? waiting || search.error
      ? []
      : options
    : keyword
      ? options.filter((o) =>
          [o.label, o.value, o.description ?? '', o.keywords ?? ''].some((text) =>
            text.toLowerCase().includes(keyword),
          ),
        )
      : options;

  const onSearch = search?.onSearch;
  useEffect(() => {
    if (!onSearch || composing) return;
    const id = setTimeout(() => onSearch(term), term ? SEARCH_DELAY : 0);
    return () => clearTimeout(id);
  }, [term, composing, onSearch]);

  const close = () => {
    setOpen(false);
    setQuery(null);
  };
  const choose = (option: SelectOption) => {
    onChange(option.value);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposingKey(event)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (step === 1 && search?.hasMore && active >= filtered.length - 1) {
        search.onMore();
        return;
      }
      setActive((i) => (filtered.length ? (i + step + filtered.length) % filtered.length : 0));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      const option = filtered[active];
      if (option) choose(option);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    }
  };

  const optionId = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    const list = listRef.current;
    const option = document.getElementById(`${listId}-${active}`);
    if (!open || !list || !option) return;
    const panel = list.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < panel.top) list.scrollTop += row.top - panel.top;
    if (row.bottom > panel.bottom) list.scrollTop += row.bottom - panel.bottom;
  }, [active, listId, open]);

  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      requiredLabel={requiredLabel}
      hideLabel={hideLabel}
    >
      {(control) => (
        <div className={styles.wrap}>
          {flag && (
            <span className={styles.flag}>
              <Flag code={flag} />
            </span>
          )}
          <input
            {...control}
            className={`${fieldStyles.control} ${styles.input}`}
            data-flag={flag ? true : undefined}
            name={name}
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={open && filtered[active] ? optionId(active) : undefined}
            autoComplete={autoComplete}
            placeholder={placeholder}
            disabled={disabled}
            value={query ?? selectedLabel}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setOpen(true);
            }}
            onFocus={(e) => e.target.select()}
            onClick={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onBlur={() => {
              setComposing(false);
              close();
              onBlur?.();
            }}
          />
          <span className={styles.chevron} aria-hidden="true" />
          {open && (
            <ScrollFade className={styles.dropdown}>
              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-label={label}
                aria-busy={waiting || undefined}
                className={styles.list}
                onScroll={(e) => {
                  const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
                  if (search?.hasMore && scrollHeight - scrollTop - clientHeight < LOAD_AHEAD_PX) search.onMore();
                }}
              >
                {filtered.length === 0 ? (
                  <li className={styles.empty} role="status">
                    {waiting ? search?.pendingLabel : (search?.error ?? noResultLabel)}
                  </li>
                ) : (
                  filtered.map((option, index) => (
                    <li
                      key={option.value}
                      id={optionId(index)}
                      role="option"
                      aria-selected={option.value === value}
                      className={`${styles.option} ${index === active ? styles.active : ''}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(option)}
                      onMouseEnter={() => setActive(index)}
                    >
                      <span className={styles.optionText}>
                        <span className={styles.optionTitle}>
                          <Flag code={option.flag} />
                          <span className="u-preview-title" title={option.label}>
                            {renderOptionLabel?.(option) ?? option.label}
                          </span>
                        </span>
                        {hasDescriptions && (
                          <span className={styles.optionDescription + ' u-preview-body'} title={option.description}>
                            {option.description}
                          </span>
                        )}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </ScrollFade>
          )}
        </div>
      )}
    </FormField>
  );
}
