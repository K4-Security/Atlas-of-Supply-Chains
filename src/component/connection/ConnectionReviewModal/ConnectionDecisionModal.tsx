import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useAcceptConnectionMutation, useRejectConnectionMutation } from '@/query/connection';
import { useMeQuery } from '@/query/auth';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
import { useToastStore } from '@/shared/ui/Toast';

import { REJECTION_KIND, REJECTION_REASON, type Disclosure, type RejectionKind } from '@/constants/connection';
import type { ConnectionRow } from '@/schema/connection';
import { DisclosureSelect } from '@/component/company/DisclosureSelect';

export function ConnectionDecisionModal({
  row,
  mode,
  onClose,
}: {
  row: ConnectionRow;
  mode: 'accept' | 'reject';
  onClose: () => void;
}) {
  const t = useTranslations('connection');
  const tCommon = useTranslations('common');
  const { data: me } = useMeQuery();
  const askDisclosure = mode === 'accept' && Boolean(me?.company && !me.company.disclosure);
  // Show partners is preselected, the same default as a connection request.
  const [disclosure, setDisclosure] = useState<Disclosure | null>('ALLOW');
  const accept = useAcceptConnectionMutation();
  const reject = useRejectConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const [kind, setKind] = useState<RejectionKind>('NEEDS_INFO');
  const [reason, setReason] = useState<string>(REJECTION_REASON.NEEDS_INFO[0]);
  const [message, setMessage] = useState('');
  const [messageTouched, setMessageTouched] = useState(false);
  const otherReason = reason === 'OTHER';
  const messageError = otherReason && !message.trim() ? tCommon('validation.required') : undefined;
  const done = () => {
    showToast(t(mode === 'accept' ? 'received.accepted' : 'received.rejected', { company: row.company.name }));
    onClose();
  };
  const confirm = () =>
    mode === 'accept'
      ? accept.mutate({ id: row.id, disclosure: (askDisclosure && disclosure) || undefined }, { onSuccess: done })
      : reject.mutate(
          { id: row.id, input: { kind, reason, message: message.trim() || undefined } },
          { onSuccess: done },
        );

  return (
    <ConfirmModal
      open
      onClose={onClose}
      onConfirm={confirm}
      tone={mode === 'accept' ? 'primary' : 'danger'}
      title={t(mode === 'accept' ? 'received.acceptTitle' : 'received.rejectTitle', { company: row.company.name })}
      confirmLabel={t(mode === 'accept' ? 'action.accept' : 'action.reject')}
      cancelLabel={tCommon('action.cancel')}
      busy={accept.isPending || reject.isPending}
      busyLabel={tCommon('state.submitting')}
      confirmDisabled={
        mode === 'reject'
          ? !reason || Boolean(messageError) || blocksSubmit(reject.error)
          : (askDisclosure && !disclosure) || blocksSubmit(accept.error)
      }
    >
      {mode === 'accept' ? (
        <div className="u-stack-sm">
          <p>{t('received.acceptBody')}</p>
          {askDisclosure && (
            <DisclosureSelect value={disclosure} onChange={setDisclosure} hint={t('disclosure.firstHint')} />
          )}
          <ErrorAlert error={accept.error} ns="connection" />
        </div>
      ) : (
        <div className="u-stack">
          <Select
            label={t('received.rejectKind')}
            value={kind}
            onChange={(e) => {
              const next = e.target.value as RejectionKind;
              setKind(next);
              setReason(REJECTION_REASON[next][0]);
              setMessageTouched(false);
              reject.reset();
            }}
            options={REJECTION_KIND.map((k) => ({ value: k, label: t(`result.kind.${k}`) }))}
          />
          <Select
            label={t('received.rejectReason')}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setMessageTouched(false);
              reject.reset();
            }}
            options={REJECTION_REASON[kind].map((v) => ({ value: v, label: t(`rejectReason.${v}`) }))}
          />
          <TextField
            label={t(otherReason ? 'received.rejectOther' : 'received.rejectMessage')}
            required={otherReason}
            requiredLabel={tCommon('validation.requiredMark')}
            maxLength={1000}
            value={message}
            error={messageTouched ? messageError : undefined}
            onBlur={() => setMessageTouched(true)}
            onChange={(e) => {
              setMessage(e.target.value);
              setMessageTouched(true);
              reject.reset();
            }}
          />
          <ErrorAlert error={reject.error} ns="connection" />
        </div>
      )}
    </ConfirmModal>
  );
}
