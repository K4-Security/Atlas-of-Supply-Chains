'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useIdentityValid, useIdentifierVerified } from '@/component/identifier/IdentifierBanner';
import { useCreateConnectionMutation } from '@/query/connection';
import { useMeQuery } from '@/query/auth';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Modal } from '@/shared/ui/Modal';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
import { Textarea } from '@/shared/ui/Textarea';
import { useToastStore } from '@/shared/ui/Toast';

import { CONNECTION_TYPE, type ConnectionType, type Disclosure } from '@/constants/connection';
import { DisclosureSelect } from '@/component/company/DisclosureSelect';

type ConnectionRequestModalProps = {
  company: { id: string; name: string } | null;
  onClose: () => void;
};

export function ConnectionRequestModal({ company, onClose }: ConnectionRequestModalProps) {
  const { t } = useTranslation(['connection', 'company', 'common']);
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  const create = useCreateConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const [type, setType] = useState<ConnectionType>('SUPPLY_PARTNER');
  const [otherType, setOtherType] = useState('');
  const [message, setMessage] = useState('');
  const { data: me } = useMeQuery();
  const askDisclosure = Boolean(me?.company && !me.company.disclosure);
  const [disclosure, setDisclosure] = useState<Disclosure | null>(null);
  const incomplete = (type === 'OTHER' && !otherType.trim()) || (askDisclosure && !disclosure);
  const disabledReason = !identifierVerified ? t('verificationRequired') : !identityValid ? t('error.IDENTITY_EXPIRED')
    : incomplete ? t('common:action.finishRequired') : null;
  const close = () => {
    setType('SUPPLY_PARTNER');
    setOtherType('');
    setMessage('');
    setDisclosure(null);
    create.reset();
    onClose();
  };
  const submit = () => {
    if (!company || disabledReason || create.isPending || blocksSubmit(create.error)) return;
    create.mutate(
      { companyId: company.id, disclosure: (askDisclosure && disclosure) || undefined, type, otherType: otherType.trim() || undefined, message: message.trim() || undefined },
      {
        onSuccess: () => {
          showToast(t('request.sent', { company: company.name }));
          close();
        },
      },
    );
  };

  return (
    <Modal
      open={Boolean(company)}
      busy={create.isPending}
      onClose={close}
      title={company ? t('request.title', { company: company.name }) : ''}
      closeLabel={t('action.close', { ns: 'common' })}
      footer={
        <>
          <Button variant="tertiary" onClick={close} disabled={create.isPending}>
            {t('action.cancel', { ns: 'common' })}
          </Button>
          <Button
            disabledReason={disabledReason}
            disabled={create.isPending || blocksSubmit(create.error)}
            onClick={submit}
          >
            {create.isPending ? t('state.submitting', { ns: 'common' }) : t('company:search.request')}
          </Button>
        </>
      }
    >
      <div className="u-stack">
        <Select
          label={t('company:search.type')}
          value={type}
          onChange={(e) => setType(e.target.value as ConnectionType)}
          options={CONNECTION_TYPE.map((v) => ({ value: v, label: t(`type.${v}`) }))}
          required
          requiredLabel={t('validation.requiredMark', { ns: 'common' })}
        />
        {type === 'OTHER' && (
          <TextField
            label={t('company:search.otherType')}
            maxLength={50}
            value={otherType}
            onChange={(e) => setOtherType(e.target.value)}
            required
            requiredLabel={t('validation.requiredMark', { ns: 'common' })}
          />
        )}
        <Textarea label={t('company:search.message')} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
        {askDisclosure && <DisclosureSelect value={disclosure} onChange={setDisclosure} hint={t('disclosure.firstHint')} />}
        <ErrorAlert error={create.error} ns="connection" />
      </div>
    </Modal>
  );
}
