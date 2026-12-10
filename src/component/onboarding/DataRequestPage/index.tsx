'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useCompanySearchQuery } from '@/query/company';
import { useDataRequestQuery } from '@/query/onboarding';
import { LegacyRedirect } from '@/layout/LegacyRedirect';
import { isGone } from '@/shared/lib/errorCause';
import { Modal } from '@/shared/ui/Modal';
import { QueryState } from '@/shared/ui/QueryState';
import { Spinner } from '@/shared/ui/Spinner';
import { useDataRequestModalStore } from '@/store/onboardingStore';

import { DataRequestForm } from './DataRequestForm';

export function NewDataRequestPage() {
  return <LegacyRedirect to={ROUTES.dataRequest} params={NEW_PARAM} />;
}
const NEW_PARAM = { new: '1' };

export function DataRequestModalHost() {
  const { open, session, options, close, dismiss } = useDataRequestModalStore();
  const pathname = usePathname();
  useEffect(() => dismiss, [pathname, dismiss]);
  if (!open) return null;
  return <DataRequestModal key={session} partnerId={options.partnerId ?? ''} fromId={options.fromId ?? null} onSent={options.onSent} onClose={close} />;
}

type ModalProps = { partnerId: string; fromId: string | null; onSent?: (id: string) => void; onClose: () => void };

function DataRequestModal({ partnerId, fromId, onSent, onClose }: ModalProps) {
  const { t } = useTranslation(['onboarding', 'common']);
  const source = useDataRequestQuery(fromId);
  const partners = useCompanySearchQuery({ q: '', field: 'ALL', identifier: [], relation: ['CONNECTED'], scope: 'partners' });
  const sourceMissing = Boolean(fromId) && isGone(source.error);
  const waiting = fromId && !source.data && !sourceMissing ? source : !partners.data ? partners : null;
  if (waiting) {
    return (
      <Modal open onClose={onClose} title={t('request.title')} closeLabel={t('action.close', { ns: 'common' })} size="wide">
        {waiting.error ? <QueryState query={{ ...waiting, data: undefined }} ns="onboarding">{() => null}</QueryState> : <Spinner label={t('state.loading', { ns: 'common' })} />}
      </Modal>
    );
  }
  return (
    <DataRequestForm
      partners={partners.data ?? []}
      partnerParam={partnerId || source.data?.company.id || ''}
      initialItems={(source.data?.items ?? []).map((i) => ({ name: i.name, sampleCode: i.sampleCode ?? undefined, guideUrl: i.guideUrl ?? '', required: i.required }))}
      again={Boolean(source.data)}
      sourceMissing={sourceMissing}
      onSent={onSent}
      onClose={onClose}
    />
  );
}
