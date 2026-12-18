import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { useResubmitConnectionMutation } from '@/query/connection';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Modal } from '@/shared/ui/Modal';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
import { Textarea } from '@/shared/ui/Textarea';
import { useToastStore } from '@/shared/ui/Toast';

import { useDemoMessage } from '@/hooks/demoMessage';
import { CONNECTION_TYPE, type ConnectionType } from '@/constants/connection';
import type { ConnectionRow } from '@/schema/connection';

export function ReviseConnectionModal({ revision, onClose }: { revision: ConnectionRow; onClose: () => void }) {
  const t = useTranslations('connection');
  const tCompany = useTranslations('company');
  const tCommon = useTranslations('common');
  const demoMessage = useDemoMessage();
  const resubmit = useResubmitConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const [revisionType, setRevisionType] = useState<ConnectionType>(revision.type ?? 'SUPPLY_PARTNER');
  const [revisionOther, setRevisionOther] = useState(revision.otherType ?? '');
  const [revisionMessage, setRevisionMessage] = useState(demoMessage(revision.message) ?? '');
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
      closeLabel={tCommon('action.close')}
      footer={
        <>
          <Button variant="tertiary" onClick={onClose} disabled={resubmit.isPending}>
            {tCommon('action.cancel')}
          </Button>
          <Button
            disabled={resubmit.isPending || blocksSubmit(resubmit.error)}
            disabledReason={revisionType === 'OTHER' && !revisionOther.trim() ? tCommon('action.finishRequired') : null}
            onClick={() =>
              resubmit.mutate(
                {
                  id: revision.id,
                  input: {
                    type: revisionType,
                    otherType: revisionOther.trim() || undefined,
                    message: revisionMessage.trim() || undefined,
                  },
                },
                {
                  onSuccess: () => {
                    showToast(t('request.sent', { company: revision.company.name }));
                    onClose();
                  },
                },
              )
            }
          >
            {resubmit.isPending ? tCommon('state.submitting') : t('sent.revise')}
          </Button>
        </>
      }
    >
      <div className="u-stack">
        {revision.decision && (
          <p className="u-box">
            {t(`result.kind.${revision.decision.kind}`)} ·{' '}
            {t.has(runtimeKey(`rejectReason.${revision.decision.reason}`))
              ? t(runtimeKey(`rejectReason.${revision.decision.reason}`))
              : tCommon('action.reasonUnavailable')}
            {revision.decision.message ? ` — ${demoMessage(revision.decision.message)}` : ''}
          </p>
        )}
        <Select
          label={tCompany('search.type')}
          value={revisionType}
          onChange={(e) => edit(() => setRevisionType(e.target.value as ConnectionType))}
          options={CONNECTION_TYPE.map((v) => ({ value: v, label: t(`type.${v}`) }))}
        />
        {revisionType === 'OTHER' && (
          <TextField
            label={tCompany('search.otherType')}
            maxLength={50}
            value={revisionOther}
            onChange={(e) => edit(() => setRevisionOther(e.target.value))}
          />
        )}
        <Textarea
          label={tCompany('search.message')}
          maxLength={1000}
          value={revisionMessage}
          onChange={(e) => edit(() => setRevisionMessage(e.target.value))}
        />
        <ErrorAlert error={resubmit.error} ns="connection" />
      </div>
    </Modal>
  );
}
