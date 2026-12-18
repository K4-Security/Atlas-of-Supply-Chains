'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useDemoMessage } from '@/hooks/demoMessage';
import {
  useCancelDataRequestMutation,
  useReturnDataRequestMutation,
  useUpdateDataRequestMutation,
} from '@/query/onboarding';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Modal } from '@/shared/ui/Modal';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { DateField } from '@/shared/ui/DateInput';
import { Textarea } from '@/shared/ui/Textarea';
import { useToastStore } from '@/shared/ui/Toast';

import { dueBase, extensionDateIssue, maxExtensionDate, nextDay, today } from '@/constants/onboarding';
import type { DataRequest } from '@/schema/onboarding';
import { DiscardModal } from '../DiscardModal';
import { hasBadLink, ItemPicker, toItemsBody, type RequestItem } from '../ItemPicker';

type Props = { request: DataRequest; onClose: () => void };
const REASON_MAX = 200;

export function EditRequestModal({ request, onClose }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const update = useUpdateDataRequestMutation();
  const showToast = useToastStore((s) => s.show);
  const formatDate = useFormatDate();
  const [items, setItems] = useState<RequestItem[]>([]);
  const [draftLeft, setDraftLeft] = useState(false);
  const [asking, setAsking] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const demoMessage = useDemoMessage();
  const savedMessage = demoMessage(request.message) ?? '';
  const [message, setMessage] = useState(savedMessage);
  const base = dueBase(request.dueDate);
  const overdue = request.dueDate < today();
  const max = maxExtensionDate();
  const dueIssue = dueDate ? extensionDateIssue(dueDate, base) : null;
  const messageChanged = message.trim() !== savedMessage;
  const changed = items.length > 0 || dueDate !== '' || messageChanged;
  const invalidFields = (overdue && !dueDate) || dueIssue !== null || items.some((item) => hasBadLink(item.guideUrl));
  const disabledReason = draftLeft
    ? t('request.draftLeft')
    : !changed
      ? tCommon('action.noChanges')
      : invalidFields
        ? tCommon('action.checkFields')
        : null;
  const close = () => (changed || draftLeft ? setAsking(true) : onClose());
  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      update.reset();
    };
  const submit = () =>
    update.mutate(
      {
        requestId: request.id,
        items: items.length ? toItemsBody(items) : undefined,
        dueDate: dueDate || undefined,
        message: messageChanged ? message.trim() : undefined,
      },
      {
        onSuccess: () => {
          showToast(t('editRequest.done', { company: request.company.name }));
          onClose();
        },
      },
    );
  return (
    <>
      <Modal
        open
        onClose={onClose}
        onAsk={changed || draftLeft ? () => setAsking(true) : undefined}
        title={t('editRequest.title', { company: request.company.name })}
        closeLabel={tCommon('action.close')}
        size="wide"
        busy={update.isPending}
        footer={
          <>
            <Button variant="tertiary" onClick={close} disabled={update.isPending}>
              {tCommon('action.cancel')}
            </Button>
            <Button
              disabledReason={disabledReason}
              disabled={update.isPending || blocksSubmit(update.error)}
              onClick={submit}
            >
              {update.isPending ? tCommon('state.submitting') : t('editRequest.submit')}
            </Button>
          </>
        }
      >
        <div className="u-stack-lg u-text">
          <p className="u-small u-muted">{t('editRequest.note')}</p>
          {overdue && <p className="u-notice u-notice-warning">{t('editRequest.overdue')}</p>}
          <DateField
            label={t('editRequest.due')}
            required={overdue}
            requiredLabel={tCommon('validation.requiredMark')}
            min={nextDay(base)}
            max={max}
            hint={t('editRequest.dueHint', { due: formatDate(request.dueDate), max: formatDate(max) })}
            error={
              dueIssue
                ? t('editRequest.dueRange', { from: formatDate(nextDay(base)), max: formatDate(max) })
                : undefined
            }
            value={dueDate}
            onChange={(e) => edit(setDueDate)(e.target.value)}
          />
          <ItemPicker
            idPrefix="edit-request"
            items={items}
            existing={request.items}
            optional
            onChange={edit(setItems)}
            onDraft={setDraftLeft}
          />
          <Textarea
            label={t('request.message')}
            maxLength={1000}
            value={message}
            onChange={(e) => edit(setMessage)(e.target.value)}
          />
          <ErrorAlert error={update.error} ns="onboarding" />
        </div>
      </Modal>
      <DiscardModal open={asking} onKeep={() => setAsking(false)} onDiscard={onClose} />
    </>
  );
}

export function CancelRequestModal({ request, onClose }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const cancel = useCancelDataRequestMutation();
  const showToast = useToastStore((s) => s.show);
  return (
    <ConfirmModal
      open
      onClose={onClose}
      onConfirm={() =>
        cancel.mutate(request.id, {
          onSuccess: () => {
            showToast(t('cancelRequest.done', { company: request.company.name }));
            onClose();
          },
        })
      }
      tone="danger"
      title={t('cancelRequest.title', { company: request.company.name })}
      confirmLabel={t('cancelRequest.action')}
      cancelLabel={tCommon('action.close')}
      busy={cancel.isPending}
      busyLabel={tCommon('state.submitting')}
      confirmDisabled={blocksSubmit(cancel.error)}
    >
      <p>{t('cancelRequest.body')}</p>
      <ErrorAlert error={cancel.error} ns="onboarding" />
    </ConfirmModal>
  );
}

export function ReturnRequestModal({ request, onClose }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const giveBack = useReturnDataRequestMutation();
  const showToast = useToastStore((s) => s.show);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  return (
    <ConfirmModal
      open
      onClose={onClose}
      onConfirm={() =>
        giveBack.mutate(
          { requestId: request.id, reason: reason.trim() },
          {
            onSuccess: () => {
              showToast(t('returned.done', { company: request.company.name }));
              onClose();
            },
          },
        )
      }
      tone="danger"
      title={t('returned.title', { company: request.company.name })}
      confirmLabel={t('returned.action')}
      cancelLabel={tCommon('action.cancel')}
      busy={giveBack.isPending}
      busyLabel={tCommon('state.submitting')}
      confirmDisabled={!reason.trim() || blocksSubmit(giveBack.error)}
    >
      <div className="u-stack">
        <p>{t('returned.body')}</p>
        <Textarea
          label={t('returned.reasonLabel')}
          hint={t('returned.reasonHint')}
          required
          requiredLabel={tCommon('validation.requiredMark')}
          maxLength={REASON_MAX}
          value={reason}
          error={touched && !reason.trim() ? tCommon('validation.required') : undefined}
          onBlur={() => setTouched(true)}
          onChange={(e) => {
            setReason(e.target.value);
            setTouched(true);
            giveBack.reset();
          }}
        />
        <ErrorAlert error={giveBack.error} ns="onboarding" />
      </div>
    </ConfirmModal>
  );
}
