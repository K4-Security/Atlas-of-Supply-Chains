'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { firstKey, runtimeKey } from '@/i18n/runtimeKey';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import {
  identifierResultQueryKey,
  useRequestIdentifierRecheckMutation,
  useRemoveIdentifierItemMutation,
  useSaveVleiMutation,
  useUpdateIdentifierItemMutation,
} from '@/query/identifier';
import { useForm } from '@/shared/hooks/useForm';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { blocksSubmit, errorCause } from '@/shared/lib/errorCause';
import { ApiError } from '@/shared/api/client';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Modal } from '@/shared/ui/Modal';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import spinnerStyles from '@/shared/ui/Spinner/Spinner.module.css';
import { StatusChip } from '@/shared/ui/StatusChip';
import { Table } from '@/shared/ui/Table';
import { TextField } from '@/shared/ui/TextField';
import { FormField } from '@/shared/ui/FormField';

import { useToastStore } from '@/shared/ui/Toast';

import {
  ACTIVE_IDENTIFIER_ITEMS,
  EXPIRY_SOON_DAYS,
  IDENTIFIER_ITEM,
  isActiveIdentifierItem,
} from '@/constants/identifier';
import { IDENTIFIER_ITEM_TONE } from '@/lib/identifier/tones';
import {
  identifierValueSchemaFor,
  VLEI_MAX,
  type IdentifierItemState,
  type IdentifierResult,
} from '@/schema/identifier';
import { isCredentialObject } from '@/lib/identifier/vlei';
import styles from './IdentityTable.module.css';
import { guideTarget } from '@/lib/guide/target';
import { identifierTarget } from '@/constants/guide';

const DAY = 86_400_000;
const POLL_MS = 500;
const isSoon = (expiresAt: string) => Date.parse(expiresAt) - Date.now() < EXPIRY_SOON_DAYS * DAY;
const actionKey = (entered: boolean, editKey: string) => (entered ? editKey : 'action.register');

/** Displays the current identifier result, including rows for unregistered types.
 * Editing saves values for later verification. Changes are locked while a check is pending. */
export function IdentityTable({ result }: { result: IdentifierResult }) {
  const t = useTranslations('identifier');
  const tCompany = useTranslations('company');
  const formatDate = useFormatDate();
  const [editing, setEditing] = useState<IdentifierItemState | null>(null);
  const [removing, setRemoving] = useState<IdentifierItemState | null>(null);
  const locked = result.status === 'VERIFYING';
  // Matches the API: every entered identifier, GLN and vLEI included, counts toward the last one.
  const lastOne = result.items.filter((i) => i.value).length <= 1;
  const rows = [...ACTIVE_IDENTIFIER_ITEMS, ...IDENTIFIER_ITEM.filter((item) => !isActiveIdentifierItem(item))].map(
    (item): IdentifierItemState =>
      result.items.find((state) => state.item === item) ?? {
        item,
        value: null,
        result: 'NOT_ENTERED',
        reason: null,
        expiresAt: null,
        fileName: null,
      },
  );

  return (
    <>
      <Table<IdentifierItemState>
        caption={t('verification.itemsTitle')}
        rows={rows}
        getRowKey={(row) => row.item}
        columns={[
          {
            key: 'item',
            header: t('identity.col.item'),
            cell: (r) => (
              <strong>
                {r.item === 'VLEI'
                  ? t('vlei.label')
                  : tCompany(runtimeKey(`registration.field.${r.item.toLowerCase()}`))}
              </strong>
            ),
          },
          {
            key: 'value',
            header: t('identity.col.value'),
            cell: (r) => {
              if (!r.value) return <span className="u-muted">—</span>;
              if (r.item === 'VLEI') {
                return (
                  <span className="u-stack-xs">
                    <span className={styles.value}>{r.fileName ?? t('vlei.onFile')}</span>
                    <span className="u-small u-muted">{t('vlei.forLei', { lei: r.value })}</span>
                  </span>
                );
              }
              return <span className={styles.value}>{r.value}</span>;
            },
          },
          {
            key: 'status',
            header: t('identity.col.status'),
            cell: (r) => (
              <span className="u-stack-xs">
                <StatusChip tone={IDENTIFIER_ITEM_TONE[r.result]}>{t(`status.item.${r.result}`)}</StatusChip>
                {r.result === 'FAILED' && r.reason && (
                  <span className="u-small u-danger">
                    {t(firstKey(t, [`reason.${r.reason}`, 'reason.UNKNOWN']))}{' '}
                    {t.has(runtimeKey(`reasonFix.${r.reason}`)) ? t(runtimeKey(`reasonFix.${r.reason}`)) : ''}
                  </span>
                )}
                {r.result === 'UNVERIFIED' && !locked && (
                  <span className="u-small u-muted">{t('identity.verifyHint')}</span>
                )}
              </span>
            ),
          },
          {
            key: 'expiresAt',
            header: t('identity.col.expiresAt'),
            cell: (r) =>
              r.expiresAt && (r.result === 'PASSED' || r.result === 'EXPIRED') ? (
                <span className="u-inline">
                  {formatDate(r.expiresAt)}
                  {r.result === 'PASSED' && isSoon(r.expiresAt) && (
                    <StatusChip tone="caution">{t('identity.soon')}</StatusChip>
                  )}
                </span>
              ) : (
                <span className="u-muted">—</span>
              ),
          },
          {
            key: 'action',
            header: t('identity.col.action'),
            actions: true,
            cell: (r) => {
              const name = t(`item.${r.item}`);
              if (!isActiveIdentifierItem(r.item)) {
                return (
                  <span className="u-muted" aria-label={t('identity.plannedOf', { item: name })}>
                    {t('identity.planned')}
                  </span>
                );
              }
              const label = t(
                runtimeKey(actionKey(Boolean(r.value), r.item === 'VLEI' ? 'vlei.replace' : 'action.edit')),
              );
              return (
                <span className="u-inline">
                  <Button
                    size="small"
                    variant="secondary"
                    disabledReason={locked ? t('page.recheckBusy') : null}
                    aria-label={`${label} ${name}`}
                    {...guideTarget(!r.value && identifierTarget('add', r.item))}
                    onClick={() => setEditing(r)}
                  >
                    {label}
                  </Button>
                  {r.value && <VerifyButton state={r} locked={locked} />}
                </span>
              );
            },
          },
        ]}
      />
      {editing && editing.item === 'VLEI' && (
        <VleiModal
          state={editing}
          lastOne={lastOne}
          onClose={() => setEditing(null)}
          onRemove={() => {
            setRemoving(editing);
            setEditing(null);
          }}
        />
      )}
      {editing && editing.item !== 'VLEI' && (
        <EditValueModal
          key={editing.item}
          state={editing}
          lastOne={lastOne}
          onClose={() => setEditing(null)}
          onRemove={() => {
            setRemoving(editing);
            setEditing(null);
          }}
        />
      )}
      {removing && <RemoveValueModal state={removing} onClose={() => setRemoving(null)} />}
    </>
  );
}

/** Verify starts the item's check (POST .../recheck) and waits until it settles. The identifier query polls while a
 * check runs; the row's status shows the result, a pass is only announced to screen readers and a failure shows a toast. */
function VerifyButton({ state, locked }: { state: IdentifierItemState; locked: boolean }) {
  const tAll = useTranslations();
  const t = useTranslations('identifier');
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const verify = useRequestIdentifierRecheckMutation();
  const [waiting, setWaiting] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const name = t(`item.${state.item}`);
  const label = t('action.verify');

  const wait = async (result: IdentifierResult) => {
    setWaiting(true);
    let item = result.items.find((s) => s.item === state.item);
    while (alive.current && item?.result === 'VERIFYING') {
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      item = queryClient
        .getQueryData<IdentifierResult>(identifierResultQueryKey)
        ?.items.find((s) => s.item === state.item);
    }
    if (!alive.current) return;
    setWaiting(false);
    // One more read once settled, so the history shows the closed check even if a poll was skipped.
    void queryClient.invalidateQueries({ queryKey: identifierResultQueryKey });
    if (item?.result === 'PASSED') setAnnouncement(t('check.passedOf', { item: name }));
    else if (item?.result === 'FAILED') showToast(t('check.failedOf', { item: name }), 'danger');
  };

  const run = () => {
    setAnnouncement('');
    verify.mutate(
      { item: state.item },
      {
        onSuccess: (result) => void wait(result),
        onError: (error) => {
          const code = error instanceof ApiError ? error.code : null;
          showToast(
            tAll(
              firstKey(tAll, [
                `identifier.error.${code}`,
                `common.error.${code}`,
                `common.submitError.${errorCause(error)}`,
              ]),
            ),
            'danger',
          );
        },
      },
    );
  };

  const busy = verify.isPending || waiting;
  // While the check runs the spinner sits inside the button, over its hidden label, so the column keeps its width.
  return (
    <>
      <Button
        size="small"
        variant="secondary"
        className={styles.verify}
        {...guideTarget(identifierTarget('verify', state.item))}
        disabled={busy}
        aria-busy={busy || undefined}
        disabledReason={locked && !busy ? t('page.recheckBusy') : null}
        aria-label={busy ? t('check.waitingOf', { item: name }) : `${label} ${name}`}
        onClick={run}
      >
        <span className={busy ? styles.hiddenLabel : undefined}>{label}</span>
        {busy && (
          <span className={`${styles.busy} ${spinnerStyles.inline}`} aria-hidden="true">
            <span className={spinnerStyles.icon} />
          </span>
        )}
      </Button>
      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </>
  );
}

type FileError = 'format' | 'size' | 'read';

/** Add or replace the vLEI credential. A new .json file is checked for its format and against the registered LEI, then
 * saved as not verified; Verify in the table starts its check. */
function VleiModal({
  state,
  lastOne,
  onClose,
  onRemove,
}: {
  state: IdentifierItemState;
  lastOne: boolean;
  onClose: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations('identifier');
  const tCommon = useTranslations('common');
  const save = useSaveVleiMutation();
  const showToast = useToastStore((s) => s.show);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [fileError, setFileError] = useState<FileError | null>(null);
  const [reading, setReading] = useState(false);
  const entered = Boolean(state.value);
  const busy = save.isPending || reading;

  const choose = async (picked: File) => {
    save.reset();
    setFile(null);
    setFileError(null);
    if (!picked.name.toLowerCase().endsWith('.json')) return setFileError('format');
    if (picked.size > VLEI_MAX) return setFileError('size');
    setReading(true);
    try {
      const text = await picked.text();
      if (isCredentialObject(text)) setFile({ name: picked.name, text });
      else setFileError('format');
    } catch {
      setFileError('read');
    } finally {
      setReading(false);
    }
  };

  const submit = () => {
    if (busy || !file) return;
    save.mutate(
      { credential: file.text, fileName: file.name },
      {
        onSuccess: () => {
          showToast(t('saved', { item: t('vlei.label') }));
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${t(runtimeKey(actionKey(entered, 'vlei.replace')))} ${t('vlei.label')}`}
      closeLabel={tCommon('action.close')}
      busy={save.isPending}
      footer={
        <>
          {entered && (
            <Button
              variant="tertiary"
              className="u-danger"
              disabled={save.isPending}
              disabledReason={lastOne ? t('remove.lastOne') : null}
              onClick={onRemove}
            >
              {t('remove.action')}
            </Button>
          )}
          <Button variant="tertiary" onClick={onClose} disabled={save.isPending}>
            {tCommon('action.cancel')}
          </Button>
          <Button
            disabled={busy || blocksSubmit(save.error)}
            disabledReason={file ? null : tCommon('action.finishRequired')}
            onClick={submit}
          >
            {save.isPending ? tCommon('state.submitting') : t('action.save')}
          </Button>
        </>
      }
    >
      <div className="u-stack">
        <FormField
          label={t('vlei.fileLabel')}
          hint={t('vlei.saveHint')}
          error={fileError ? t(`vlei.fileError.${fileError}`) : undefined}
        >
          {({ id, ...describedBy }) => (
            <span className="u-inline">
              <input
                ref={inputRef}
                type="file"
                accept=".json,application/json"
                className="visually-hidden"
                tabIndex={-1}
                aria-hidden="true"
                disabled={busy}
                onChange={(event) => {
                  const picked = event.target.files?.[0];
                  event.target.value = '';
                  if (picked) void choose(picked);
                }}
              />
              <Button
                id={id}
                variant="secondary"
                size="small"
                disabled={busy}
                {...describedBy}
                onClick={() => inputRef.current?.click()}
              >
                {t(file ? 'vlei.chooseOther' : 'vlei.choose')}
              </Button>
              <span className={`${styles.value} ${file ? '' : 'u-muted'}`}>{file?.name ?? t('vlei.noFile')}</span>
            </span>
          )}
        </FormField>
        <ErrorAlert error={save.error} ns="identifier" />
      </div>
    </Modal>
  );
}

function RemoveValueModal({ state, onClose }: { state: IdentifierItemState; onClose: () => void }) {
  const t = useTranslations('identifier');
  const tCommon = useTranslations('common');
  const remove = useRemoveIdentifierItemMutation();
  const showToast = useToastStore((s) => s.show);
  const item = t(`item.${state.item}`);
  return (
    <ConfirmModal
      open
      onClose={onClose}
      onConfirm={() =>
        remove.mutate(state.item, {
          onSuccess: () => {
            showToast(t('remove.done', { item }));
            onClose();
          },
        })
      }
      tone="danger"
      title={t('remove.title', { item })}
      confirmLabel={t('remove.action')}
      cancelLabel={t('action.cancel')}
      busy={remove.isPending}
      busyLabel={tCommon('state.submitting')}
      confirmDisabled={blocksSubmit(remove.error)}
    >
      <p>{t('remove.body')}</p>
      <p className="u-break u-muted">{state.value}</p>
      <ErrorAlert error={remove.error} ns="identifier" />
    </ConfirmModal>
  );
}

/** Add or edit a value. Saving checks the format only; Verify in the table starts the check. */
function EditValueModal({
  state,
  lastOne,
  onClose,
  onRemove,
}: {
  state: IdentifierItemState;
  lastOne: boolean;
  onClose: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations('identifier');
  const tCompany = useTranslations('company');
  const tCommon = useTranslations('common');
  const update = useUpdateIdentifierItemMutation();
  const showToast = useToastStore((s) => s.show);
  const form = useForm(
    useMemo(() => z.object({ value: identifierValueSchemaFor(state.item) }), [state.item]),
    { value: state.value ?? '' },
    {
      onEdit: () => {
        if (update.error) update.reset();
      },
    },
  );
  const name = t(`item.${state.item}`);
  const unchanged = Boolean(state.value) && form.values.value.trim() === state.value;
  const blocked = update.isPending || !form.isValid || unchanged || blocksSubmit(update.error);
  const blockedReason = unchanged
    ? tCommon('action.noChanges')
    : !form.values.value.trim()
      ? tCommon('action.finishRequired')
      : !form.isValid
        ? tCommon('action.checkFields')
        : null;

  const save = () => {
    if (!form.data || blocked) return;
    update.mutate(
      { item: state.item, value: form.data.value },
      {
        onSuccess: () => {
          showToast(t('saved', { item: name }));
          onClose();
        },
      },
    );
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${t(runtimeKey(actionKey(Boolean(state.value), 'action.edit')))} ${name}`}
      closeLabel={tCommon('action.close')}
      busy={update.isPending}
      footer={
        <>
          {state.value && (
            <Button
              variant="tertiary"
              className="u-danger"
              disabled={update.isPending}
              disabledReason={lastOne ? t('remove.lastOne') : null}
              onClick={onRemove}
            >
              {t('remove.action')}
            </Button>
          )}
          <Button variant="tertiary" onClick={onClose} disabled={update.isPending}>
            {tCommon('action.cancel')}
          </Button>
          <Button
            disabled={update.isPending || blocksSubmit(update.error)}
            disabledReason={blockedReason}
            onClick={save}
          >
            {update.isPending ? tCommon('state.submitting') : t('action.save')}
          </Button>
        </>
      }
    >
      <form className="u-stack" onSubmit={handleSubmit} noValidate>
        <TextField
          label={tCompany(runtimeKey(`registration.field.${state.item.toLowerCase()}`))}
          hint={t(runtimeKey(unchanged ? `identity.unchangedHintOf.${state.item}` : 'identity.saveHint'))}
          spellCheck={false}
          maxLength={200}
          required
          autoFocus
          {...form.field('value')}
        />
        <ErrorAlert error={update.error} ns="identifier" />
      </form>
    </Modal>
  );
}
