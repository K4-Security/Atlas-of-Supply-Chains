'use client';

import { useId, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import fieldStyles from '@/shared/ui/FormField/FormField.module.css';

import {
  ITEM_NAME_MAX,
  isHttpsLink,
  LINK_MAX,
  REQUEST_ITEMS_MAX,
  SAMPLE_CHIPS,
  type SampleDataItem,
} from '@/constants/onboarding';
import { itemKey } from '@/lib/onboarding/itemKey';
import { DataGuideLink } from '../DataGuideLink';
import styles from './ItemPicker.module.css';

export type RequestItem = { name: string; sampleCode?: SampleDataItem; guideUrl: string; required: boolean };
/** Trims each guide URL and omits it when the field is blank. */
export const toItemsBody = (items: RequestItem[]) =>
  items.map((i) => ({ ...i, guideUrl: i.guideUrl.trim() || undefined }));
/** Reports whether a nonblank guide URL fails HTTPS validation. */
export const hasBadLink = (value: string) => value.trim() !== '' && !isHttpsLink(value);

type ItemPickerProps = {
  items: RequestItem[];
  onChange: (items: RequestItem[]) => void;
  existing?: { name: string; sampleCode?: string | null }[];
  optional?: boolean;
  onDraft: (left: boolean) => void;
  idPrefix: string;
};

export function ItemPicker({ items, onChange, existing = [], optional = false, onDraft, idPrefix }: ItemPickerProps) {
  const t = useTranslations('onboarding');
  const [draft, setDraft] = useState('');
  const [draftLink, setDraftLink] = useState('');
  const writeDraft = (name: string, link: string) => {
    setDraft(name);
    setDraftLink(link);
    onDraft(Boolean(name.trim() || link.trim()));
  };

  const label = (item: Pick<RequestItem, 'name' | 'sampleCode'>) =>
    item.sampleCode ? t(`sampleItem.${item.sampleCode}`) : item.name;
  const taken = (list: { name: string; sampleCode?: string | null }[], name: string) =>
    list.some((it) => itemKey(it) === itemKey({ name }));
  const inExisting = (name: string) => taken(existing, name);
  const hasItem = (name: string) => taken(items, name) || inExisting(name);
  const full = existing.length + items.length >= REQUEST_ITEMS_MAX;
  const addItem = (item: RequestItem) => {
    if (!item.name.trim() || hasItem(item.name) || full) return;
    onChange([...items, item]);
  };
  const removeItem = (name: string) => onChange(items.filter((it) => itemKey(it) !== itemKey({ name })));
  const update = (name: string, patch: Partial<RequestItem>) =>
    onChange(items.map((it) => (it.name === name ? { ...it, ...patch } : it)));

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hasBadLink(draftLink) || full) return;
    addItem({ name: draft.trim(), guideUrl: draftLink.trim(), required: true });
    writeDraft('', '');
  };

  return (
    <fieldset className={styles.items}>
      <legend className={styles.legend}>
        {t(optional ? 'editRequest.items' : 'request.items')}
        {!optional && (
          <span className="u-danger" aria-hidden="true">
            {' *'}
          </span>
        )}
      </legend>
      <div className="u-stack-xs">
        <p className="u-small u-muted">{t('request.itemsHint')}</p>
        <DataGuideLink />
      </div>

      <section className={styles.block} aria-labelledby={`${idPrefix}-samples`}>
        <h3 id={`${idPrefix}-samples`} className={styles.blockTitle}>
          {t('request.samplesTitle')}
        </h3>
        <div className="u-cluster">
          {SAMPLE_CHIPS.map((code) => {
            const already = inExisting(code);
            const added = taken(items, code);
            if (already || (full && !added))
              return (
                <Button
                  key={code}
                  variant="tertiary"
                  disabledReason={t(already ? 'request.alreadyRequested' : 'request.itemsFull', {
                    max: REQUEST_ITEMS_MAX,
                  })}
                >
                  {already ? '✓' : '+'} {t(`sampleItem.${code}`)}
                </Button>
              );
            return (
              <Button
                variant="unstyled"
                key={code}
                type="button"
                className={styles.chip}
                aria-pressed={added}
                onClick={() =>
                  added ? removeItem(code) : addItem({ name: code, sampleCode: code, guideUrl: '', required: true })
                }
              >
                {added ? '✓' : '+'} {t(`sampleItem.${code}`)}
              </Button>
            );
          })}
        </div>
      </section>

      <section className={styles.block} aria-labelledby={`${idPrefix}-custom`}>
        <h3 id={`${idPrefix}-custom`} className={styles.blockTitle}>
          {t('request.customTitle')}
        </h3>
        <form className={styles.addRow} onSubmit={handleAdd}>
          <input
            className={fieldStyles.control}
            aria-label={t('request.itemName')}
            placeholder={t('request.itemPlaceholder')}
            maxLength={ITEM_NAME_MAX}
            value={draft}
            onChange={(e) => writeDraft(e.target.value, draftLink)}
          />
          <LinkInput label={t('request.linkLabel')} value={draftLink} onChange={(link) => writeDraft(draft, link)} />
          <Button
            type="submit"
            variant="secondary"
            disabled={!draft.trim() || hasItem(draft.trim()) || hasBadLink(draftLink) || full}
          >
            {t('request.add')}
          </Button>
        </form>
        {draft.trim() && hasItem(draft.trim()) && <p className="u-small u-danger">{t('request.duplicateItem')}</p>}
        {(draft.trim() || draftLink.trim()) && !hasItem(draft.trim()) && (
          <p className="u-small u-warning">{t('request.draftLeft')}</p>
        )}
        {full && <p className="u-small u-muted">{t('request.itemsFull', { max: REQUEST_ITEMS_MAX })}</p>}
      </section>

      <section className={styles.selected} aria-labelledby={`${idPrefix}-selected`}>
        <h3 id={`${idPrefix}-selected`} className={styles.blockTitle}>
          {t(existing.length ? 'request.addingTitle' : 'request.selectedTitle', { count: items.length })}
        </h3>
        {items.length > 0 && <p className="u-small u-muted">{t('request.requiredHint')}</p>}
        {items.length === 0 ? (
          <p className="u-empty">{t('request.noItems')}</p>
        ) : (
          <ul className={styles.itemList}>
            {items.map((item) => (
              <li key={item.name} className={styles.item}>
                <span className={styles.itemName}>{label(item)}</span>
                <LinkInput
                  label={t('request.linkOf', { name: label(item) })}
                  value={item.guideUrl}
                  onChange={(guideUrl) => update(item.name, { guideUrl })}
                />
                <Checkbox
                  label={t('common.required')}
                  checked={item.required}
                  onChange={(e) => update(item.name, { required: e.target.checked })}
                />
                <Button
                  variant="ghost"
                  aria-label={t('request.remove', { name: label(item) })}
                  onClick={() => removeItem(item.name)}
                >
                  ×
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </fieldset>
  );
}

function LinkInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const t = useTranslations('onboarding');
  const errorId = useId();
  const bad = hasBadLink(value);
  return (
    <span className={styles.link}>
      <input
        type="url"
        className={fieldStyles.control}
        aria-label={label}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? errorId : undefined}
        placeholder={t('request.linkPlaceholder')}
        spellCheck={false}
        maxLength={LINK_MAX}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {bad && (
        <span id={errorId} className="u-small u-danger">
          {t('submission.linkError')}
        </span>
      )}
    </span>
  );
}
