'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { useCompanyDetailQuery, useRequestPartnerFacetsQuery } from '@/query/company';
import { useDataRequestQuery } from '@/query/onboarding';
import { LegacyRedirect } from '@/layout/LegacyRedirect';
import { isGone } from '@/shared/lib/errorCause';
import { Modal } from '@/shared/ui/Modal';
import { QueryState } from '@/shared/ui/QueryState';
import { Spinner } from '@/shared/ui/Spinner';
import { useDataRequestModalStore } from '@/store/onboardingStore';

import { DataRequestForm } from './DataRequestForm';
import { usePathname } from '@/i18n/navigation';

export function NewDataRequestPage() {
  return <LegacyRedirect to={ROUTES.dataRequest} params={NEW_PARAM} />;
}
const NEW_PARAM = { new: '1' };

export function DataRequestModalHost() {
  const { open, session, options, close, dismiss } = useDataRequestModalStore();
  const pathname = usePathname();
  useEffect(() => dismiss, [pathname, dismiss]);
  if (!open) return null;
  return (
    <DataRequestModal
      key={session}
      partnerId={options.partnerId ?? ''}
      fromId={options.fromId ?? null}
      onSent={options.onSent}
      onClose={close}
    />
  );
}

type ModalProps = { partnerId: string; fromId: string | null; onSent?: (id: string) => void; onClose: () => void };

function DataRequestModal({ partnerId, fromId, onSent, onClose }: ModalProps) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const source = useDataRequestQuery(fromId);
  const facets = useRequestPartnerFacetsQuery();
  const sourceMissing = Boolean(fromId) && isGone(source.error);
  const presetId = partnerId || source.data?.company.id || '';
  // Read by ID, because the partner may not be on the first page of the picker. A cached copy can predate the
  // connection and would leave the partner unselected, so the form waits for a fresh answer.
  const preset = useCompanyDetailQuery(presetId || null);
  const waiting =
    fromId && !source.data && !sourceMissing
      ? source
      : !facets.data
        ? facets
        : presetId && !isGone(preset.error) && (!preset.data || !preset.isFetchedAfterMount)
          ? preset
          : null;
  if (waiting || !facets.data) {
    return (
      <Modal open onClose={onClose} title={t('request.title')} closeLabel={tCommon('action.close')} size="wide">
        {waiting?.error && !waiting.isFetching ? (
          <QueryState query={{ ...waiting, data: undefined }} ns="onboarding">
            {() => null}
          </QueryState>
        ) : (
          <Spinner label={tCommon('state.loading')} />
        )}
      </Modal>
    );
  }
  return (
    <DataRequestForm
      facets={facets.data}
      partnerParam={presetId}
      presetPartner={isGone(preset.error) ? null : (preset.data ?? null)}
      initialItems={(source.data?.items ?? []).map((i) => ({
        name: i.name,
        sampleCode: i.sampleCode ?? undefined,
        guideUrl: i.guideUrl ?? '',
        required: i.required,
      }))}
      again={Boolean(source.data)}
      sourceMissing={sourceMissing}
      onSent={onSent}
      onClose={onClose}
    />
  );
}
