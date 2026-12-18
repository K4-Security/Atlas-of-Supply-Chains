'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useIdentityValid, useIdentifierVerified } from '@/hooks/identifier';
import { useCreateConnectionMutation } from '@/query/connection';
import { useMeQuery } from '@/query/auth';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { GuideNote } from '@/component/guide/GuideNote';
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
  const t = useTranslations('connection');
  const tCompany = useTranslations('company');
  const tCommon = useTranslations('common');
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  const create = useCreateConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const [type, setType] = useState<ConnectionType>('SUPPLY_PARTNER');
  const [otherType, setOtherType] = useState('');
  const [message, setMessage] = useState('');
  const { data: me } = useMeQuery();
  const askDisclosure = Boolean(me?.company && !me.company.disclosure);
  // Show partners is preselected: an unset choice already counts as allowed on the server.
  const [disclosure, setDisclosure] = useState<Disclosure | null>('ALLOW');
  const incomplete = (type === 'OTHER' && !otherType.trim()) || (askDisclosure && !disclosure);
  const disabledReason = !identifierVerified
    ? t('verificationRequired')
    : !identityValid
      ? t('error.IDENTITY_EXPIRED')
      : incomplete
        ? tCommon('action.finishRequired')
        : null;
  const close = () => {
    setType('SUPPLY_PARTNER');
    setOtherType('');
    setMessage('');
    setDisclosure('ALLOW');
    create.reset();
    onClose();
  };
  const submit = () => {
    if (!company || disabledReason || create.isPending || blocksSubmit(create.error)) return;
    create.mutate(
      {
        companyId: company.id,
        disclosure: (askDisclosure && disclosure) || undefined,
        type,
        otherType: otherType.trim() || undefined,
        message: message.trim() || undefined,
      },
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
      closeLabel={tCommon('action.close')}
      footer={
        <>
          <Button variant="tertiary" onClick={close} disabled={create.isPending}>
            {tCommon('action.cancel')}
          </Button>
          <Button
            disabledReason={disabledReason}
            disabled={create.isPending || blocksSubmit(create.error)}
            onClick={submit}
          >
            {create.isPending ? tCommon('state.submitting') : tCompany('search.request')}
          </Button>
        </>
      }
    >
      <div className="u-stack">
        <GuideNote step="connect">{t('request.hint')}</GuideNote>
        <Select
          label={tCompany('search.type')}
          value={type}
          onChange={(e) => setType(e.target.value as ConnectionType)}
          options={CONNECTION_TYPE.map((v) => ({ value: v, label: t(`type.${v}`) }))}
          required
          requiredLabel={tCommon('validation.requiredMark')}
        />
        {type === 'OTHER' && (
          <TextField
            label={tCompany('search.otherType')}
            maxLength={50}
            value={otherType}
            onChange={(e) => setOtherType(e.target.value)}
            required
            requiredLabel={tCommon('validation.requiredMark')}
          />
        )}
        <Textarea
          label={tCompany('search.message')}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        {askDisclosure && (
          <DisclosureSelect value={disclosure} onChange={setDisclosure} hint={t('disclosure.firstHint')} />
        )}
        <ErrorAlert error={create.error} ns="connection" />
      </div>
    </Modal>
  );
}
