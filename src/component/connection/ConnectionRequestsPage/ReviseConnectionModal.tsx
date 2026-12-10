import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useResubmitConnectionMutation } from '@/query/connection';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Modal } from '@/shared/ui/Modal';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
import { Textarea } from '@/shared/ui/Textarea';
import { useToastStore } from '@/shared/ui/Toast';

import { CONNECTION_TYPE, type ConnectionType } from '@/constants/connection';
import type { ConnectionRow } from '@/schema/connection';

export function ReviseConnectionModal({ revision, onClose }: { revision: ConnectionRow; onClose: () => void }) {
  const { t } = useTranslation(['connection', 'company', 'common']);
  const resubmit = useResubmitConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const [revisionType, setRevisionType] = useState<ConnectionType>(revision.type ?? 'SUPPLY_PARTNER');
  const [revisionOther, setRevisionOther] = useState(revision.otherType ?? '');
  const [revisionMessage, setRevisionMessage] = useState(revision.message ?? '');
  const edit = (apply: () => void) => {
    apply();
    if (resubmit.error) resubmit.reset();
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={resubmit.isPending}
      title={t('sent.reviseTitle')}
      closeLabel={t('action.close', { ns: 'common' })}
      footer={
        <>
          <Button variant="tertiary" onClick={onClose} disabled={resubmit.isPending}>
            {t('action.cancel', { ns: 'common' })}
          </Button>
          <Button
            disabled={resubmit.isPending || blocksSubmit(resubmit.error)}
            disabledReason={revisionType === 'OTHER' && !revisionOther.trim() ? t('common:action.finishRequired') : null}
            onClick={() =>
              resubmit.mutate(
                { id: revision.id, input: { type: revisionType, otherType: revisionOther.trim() || undefined, message: revisionMessage.trim() || undefined } },
                {
                  onSuccess: () => {
                    showToast(t('request.sent', { company: revision.company.name }));
                    onClose();
                  },
                },
              )
            }
          >
            {resubmit.isPending ? t('state.submitting', { ns: 'common' }) : t('sent.revise')}
          </Button>
        </>
      }
    >
      <div className="u-stack">
        {revision.decision && (
          <p className="u-box">
            {t(`result.kind.${revision.decision.kind}`)} · {t(`rejectReason.${revision.decision.reason}`, { defaultValue: t('common:action.reasonUnavailable') })}
            {revision.decision.message ? ` — ${revision.decision.message}` : ''}
          </p>
        )}
        <Select
          label={t('company:search.type')}
          value={revisionType}
          onChange={(e) => edit(() => setRevisionType(e.target.value as ConnectionType))}
          options={CONNECTION_TYPE.map((v) => ({ value: v, label: t(`type.${v}`) }))}
        />
        {revisionType === 'OTHER' && (
          <TextField label={t('company:search.otherType')} maxLength={50} value={revisionOther} onChange={(e) => edit(() => setRevisionOther(e.target.value))} />
        )}
        <Textarea label={t('company:search.message')} maxLength={1000} value={revisionMessage} onChange={(e) => edit(() => setRevisionMessage(e.target.value))} />
        <ErrorAlert error={resubmit.error} ns="connection" />
      </div>
    </Modal>
  );
}
