import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useIdentifierVerified } from '@/hooks/identifier';
import {
  useApproveExtensionMutation,
  useRejectExtensionMutation,
  useRequestExtensionMutation,
} from '@/query/onboarding';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Modal } from '@/shared/ui/Modal';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { DateField } from '@/shared/ui/DateInput';
import { TextField } from '@/shared/ui/TextField';
import { useToastStore } from '@/shared/ui/Toast';

import { extensionDateIssue, maxExtensionDate, nextDay } from '@/constants/onboarding';
import type { DataRequest } from '@/schema/onboarding';

const REASON_MAX = 200;

export function SupplierExtension({ request }: { request: DataRequest }) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const mutation = useRequestExtensionMutation();
  const identifierVerified = useIdentifierVerified();
  const showToast = useToastStore((s) => s.show);
  const [open, setOpen] = useState(false);
  const formatDate = useFormatDate();
  const [until, setUntil] = useState('');
  const [untilTouched, setUntilTouched] = useState(false);
  const issue = until ? extensionDateIssue(until, request.dueDate) : null;
  const untilError = issue
    ? t(`extension.dateIssue.${issue}`, { due: formatDate(request.dueDate), max: formatDate(maxExtensionDate()) })
    : untilTouched && !until
      ? tCommon('validation.required')
      : undefined;
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const used = request.extension && request.extension.status !== 'CLOSED';
  const blocked = request.canRequestExtension
    ? identifierVerified
      ? null
      : t('common.ownVerificationRequired')
    : t(used ? 'extension.blocked.used' : 'extension.blocked.pastDue');
  const reasonError = touched && !reason.trim() ? tCommon('validation.required') : undefined;
  const close = () => {
    setOpen(false);
    setReason('');
    setTouched(false);
    setUntil('');
    setUntilTouched(false);
    mutation.reset();
  };
  return (
    <>
      <Button variant="secondary" disabledReason={blocked} onClick={() => setOpen(true)}>
        {t('extension.request')}
      </Button>
      <Modal
        open={open}
        busy={mutation.isPending}
        onClose={close}
        title={t('extension.requestTitle')}
        closeLabel={tCommon('action.close')}
        footer={
          <>
            <Button variant="tertiary" onClick={close} disabled={mutation.isPending}>
              {tCommon('action.cancel')}
            </Button>
            <Button
              disabled={mutation.isPending || blocksSubmit(mutation.error)}
              disabledReason={
                !until || !reason.trim()
                  ? tCommon('action.finishRequired')
                  : issue
                    ? tCommon('action.checkFields')
                    : null
              }
              onClick={() =>
                mutation.mutate(
                  { requestId: request.id, until, reason: reason.trim() },
                  {
                    onSuccess: () => {
                      showToast(t('extension.requested', { company: request.company.name }));
                      close();
                    },
                  },
                )
              }
            >
              {mutation.isPending ? tCommon('state.submitting') : t('extension.send')}
            </Button>
          </>
        }
      >
        <div className="u-stack">
          <p className="u-small u-muted">{t('extension.requestHint')}</p>
          <DateField
            label={t('extension.until')}
            required
            requiredLabel={tCommon('validation.requiredMark')}
            min={nextDay(request.dueDate)}
            max={maxExtensionDate()}
            hint={t('extension.untilHint', { due: formatDate(request.dueDate), max: formatDate(maxExtensionDate()) })}
            value={until}
            error={untilError}
            onBlur={() => setUntilTouched(true)}
            onChange={(e) => {
              setUntil(e.target.value);
              mutation.reset();
            }}
          />
          <TextField
            label={t('extension.reasonLabel')}
            required
            requiredLabel={tCommon('validation.requiredMark')}
            maxLength={REASON_MAX}
            value={reason}
            error={reasonError}
            onBlur={() => setTouched(true)}
            onChange={(e) => {
              setReason(e.target.value);
              setTouched(true);
              mutation.reset();
            }}
          />
          <ErrorAlert error={mutation.error} ns="onboarding" />
        </div>
      </Modal>
    </>
  );
}

export function RequesterExtension({ request }: { request: DataRequest }) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const approve = useApproveExtensionMutation();
  const reject = useRejectExtensionMutation();
  const showToast = useToastStore((s) => s.show);
  const [mode, setMode] = useState<'approve' | 'reject' | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const formatDate = useFormatDate();
  const identifierVerified = useIdentifierVerified();
  const identifierReason = identifierVerified ? null : t('common.ownVerificationRequired');
  const ext = request.extension;
  if (!ext) return null;
  const approveReason =
    identifierReason ?? (extensionDateIssue(ext.until, request.dueDate) ? t('error.EXTENSION_DATE_PAST') : null);
  const close = () => {
    setMode(null);
    setRejectReason('');
    approve.reset();
    reject.reset();
  };
  const done = (key: 'extension.approved' | 'extension.rejected') => () => {
    showToast(t(key, { company: request.company.name }));
    close();
  };
  const busy = approve.isPending || reject.isPending;
  return (
    <>
      <Button
        size="small"
        variant="tertiary"
        disabledReason={identifierReason}
        aria-label={`${request.company.name} ${t('extension.reject')}`}
        onClick={() => setMode('reject')}
      >
        {t('extension.reject')}
      </Button>
      <Button
        size="small"
        disabledReason={approveReason}
        aria-label={`${request.company.name} ${t('extension.approve')}`}
        onClick={() => setMode('approve')}
      >
        {t('extension.approve')}
      </Button>
      <ConfirmModal
        open={mode !== null}
        onClose={close}
        onConfirm={() =>
          mode === 'approve'
            ? approve.mutate(request.id, { onSuccess: done('extension.approved') })
            : reject.mutate(
                { requestId: request.id, reason: rejectReason.trim() || undefined },
                { onSuccess: done('extension.rejected') },
              )
        }
        tone={mode === 'reject' ? 'danger' : 'primary'}
        title={t(mode === 'reject' ? 'extension.rejectTitle' : 'extension.approveTitle', {
          company: request.company.name,
        })}
        confirmLabel={t(mode === 'reject' ? 'extension.reject' : 'extension.approve')}
        cancelLabel={tCommon('action.cancel')}
        busy={busy}
        busyLabel={tCommon('state.submitting')}
        confirmDisabled={blocksSubmit(approve.error ?? reject.error)}
      >
        <div className="u-stack-sm">
          {mode === 'approve' ? (
            <p>{t('extension.approveBody', { date: formatDate(ext.until) })}</p>
          ) : (
            <TextField
              label={t('extension.rejectReasonOptional')}
              maxLength={REASON_MAX}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                reject.reset();
              }}
            />
          )}
          <ErrorAlert error={approve.error ?? reject.error} ns="onboarding" />
        </div>
      </ConfirmModal>
    </>
  );
}
