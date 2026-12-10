import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { ROUTES } from '@/shared/config';
import { useIdentityValid, useIdentifierVerified } from '@/component/identifier/IdentifierBanner';
import { useCompanySearchQuery } from '@/query/company';
import { useCreateDataRequestMutation } from '@/query/onboarding';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { useForm } from '@/shared/hooks/useForm';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { CompanyName } from '@/component/company/CompanyName';
import { CompanyPicker } from '@/component/company/CompanyPicker';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { inPeriod } from '@/shared/lib/inPeriod';
import { useFilters, usePeriodGroup } from '@/shared/ui/FilterPanel';
import { Modal } from '@/shared/ui/Modal';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { StateView } from '@/shared/ui/StateView';
import { DateField } from '@/shared/ui/DateInput';
import { Textarea } from '@/shared/ui/Textarea';
import { useToastStore } from '@/shared/ui/Toast';

import { DUE_DEFAULT_DAYS, dueAfter, dueBase, extensionDateIssue, isHttpsLink, maxExtensionDate, nextDay, SAMPLE_DATA_ITEMS } from '@/constants/onboarding';
import { DataItemName } from '../DataCells';
import { DiscardModal } from '../DiscardModal';
import { ItemPicker, toItemsBody, type RequestItem } from '../ItemPicker';

const requestSchema = z.object({
  supplierId: z.string().min(1, 'validation.required'),
  dueDate: z.string().min(1, 'validation.required').refine((v) => !v || extensionDateIssue(v, dueBase(null)) === null, 'validation.dueRange'),
  message: z.string().max(1000),
  items: z
    .array(z.object({ name: z.string(), sampleCode: z.enum(SAMPLE_DATA_ITEMS).optional(), guideUrl: z.string().refine((v) => !v.trim() || isHttpsLink(v)), required: z.boolean() }))
    .min(1, 'validation.required'),
});
type RequestValues = z.infer<typeof requestSchema>;

type Partner = NonNullable<ReturnType<typeof useCompanySearchQuery>['data']>[number];

export function DataRequestForm({
  partners,
  partnerParam,
  initialItems,
  again,
  sourceMissing,
  onSent,
  onClose,
}: {
  partners: Partner[];
  partnerParam: string;
  initialItems: RequestItem[];
  again: boolean;
  sourceMissing: boolean;
  onSent?: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation(['onboarding', 'common']);
  const [draftLeft, setDraftLeft] = useState(false);
  const [asking, setAsking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const create = useCreateDataRequestMutation();
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  const formatDate = useFormatDate();
  const showToast = useToastStore((s) => s.show);

  const connectedSuppliers = partners.filter((p) => p.relation === 'CONNECTED' && p.identifierStatus === 'VERIFIED');
  const suppliers = connectedSuppliers.filter((p) => p.validity === 'VALID');
  const preset = suppliers.some((s) => s.id === partnerParam) ? partnerParam : '';
  const initial = (): RequestValues => ({ supplierId: preset, dueDate: dueAfter(DUE_DEFAULT_DAYS), message: '', items: initialItems });
  const form = useForm(requestSchema, initial, { onEdit: () => create.reset() });
  const dirty = draftLeft || JSON.stringify(form.values) !== JSON.stringify(initial());
  const close = () => (dirty ? setAsking(true) : onClose());
  const expiredSuppliers = connectedSuppliers.length - suppliers.length;
  const confirmSupplier = suppliers.find((s) => s.id === form.data?.supplierId);
  const countryName = useCountryName();
  const countries = [...new Set(suppliers.map((s) => s.country ?? ''))]
    .filter(Boolean)
    .sort((a, b) => suppliers.filter((s) => s.country === b).length - suppliers.filter((s) => s.country === a).length);
  const periodGroup = usePeriodGroup(t('request.filter.connectedAt'));
  const filters = useFilters<Partner>(
    [
      { key: 'view', label: t('request.filter.view'), options: [{ value: 'noOpen', label: t('request.filter.noOpen') }] },
      { key: 'country', label: t('request.filter.country'), kind: 'search', options: countries.map((c) => ({ value: c, label: countryName(c) ?? c, flag: c })) },
      periodGroup,
    ],
    {
      view: (s) => s.data.sentOpen === 0,
      country: (s, selected) => selected.includes(s.country ?? ''),
      period: (s, [period]) => inPeriod(s.relationAt, period),
    },
  );
  const matched = filters.apply(suppliers);
  const pickable = suppliers
    .filter((s) => matched.includes(s) || s.id === form.values.supplierId)
    .sort((a, b) => (b.relationAt ?? '').localeCompare(a.relationAt ?? ''));

  const submit = () => {
    if (!form.data || create.isPending || blocksSubmit(create.error)) return;
    const { supplierId, dueDate, message, items: list } = form.data;
    const company = suppliers.find((s) => s.id === supplierId)?.name ?? '';
    create.mutate(
      { supplierId, dueDate, message: message.trim() || undefined, items: toItemsBody(list) },
      {
        onSuccess: (created) => {
          showToast(t('request.sent', { company }));
          onClose();
          onSent?.(created.id);
        },
        // The error is shown in the form, next to the fields to fix.
        onError: () => setConfirming(false),
      },
    );
  };

  if (suppliers.length === 0) {
    return (
      <Modal open onClose={onClose} title={t('request.title')} closeLabel={t('action.close', { ns: 'common' })} size="wide">
        <div className="u-text">
          <StateView
            title={t('request.noPartnersTitle')}
            description={[t('request.noPartnersHint'), expiredSuppliers > 0 && t('request.expiredPartners', { count: expiredSuppliers })].filter(Boolean).join(' ')}
            actions={
              <ButtonLink href={ROUTES.companySearch} onClick={onClose}>
                {t('request.findPartners')}
              </ButtonLink>
            }
          />
        </div>
      </Modal>
    );
  }

  return (
    <>
    <Modal
      open
      onClose={onClose}
      onAsk={dirty ? () => setAsking(true) : undefined}
      title={t('request.title')}
      closeLabel={t('action.close', { ns: 'common' })}
      size="wide"
      busy={create.isPending}
      footer={
        <>
          <Button variant="tertiary" onClick={close} disabled={create.isPending}>
            {t('request.cancel')}
          </Button>
          <Button disabled={create.isPending || blocksSubmit(create.error)} disabledReason={!identifierVerified ? t('common.ownVerificationRequired') : !identityValid ? t('common.ourExpired') : draftLeft ? t('request.draftLeft') : !form.isValid ? t('common:action.finishRequired') : null} onClick={() => form.data && setConfirming(true)}>
            {create.isPending ? t('state.submitting', { ns: 'common' }) : t('request.submit')}
          </Button>
        </>
      }
    >
    <div className="u-stack-lg u-text">
      {again && <p className="u-notice">{t('request.againNote')}</p>}
      {sourceMissing && <Alert tone="warning">{t('request.sourceMissing')}</Alert>}
      {partnerParam && !preset && <Alert tone="warning">{t('request.partnerMissing')}</Alert>}
      <CompanyPicker
        label={t('request.partner')}
        hint={[
          t('request.partnerHint', { count: matched.length }),
          expiredSuppliers > 0 && t('request.expiredPartners', { count: expiredSuppliers }),
        ]
          .filter(Boolean)
          .join(' ')}
        placeholder={t('request.partnerPlaceholder')}
        filters={filters}
        companies={pickable.map((s) => ({
          id: s.id,
          name: s.name,
          identifierStatus: s.identifierStatus,
          validity: s.validity,
          detail: [s.partnerRelation && t(`request.side.${s.partnerRelation}`), countryName(s.country), s.did, s.relationAt && t('request.connectedAt', { date: formatDate(s.relationAt) }), s.data.stage && t(`stage.${s.data.stage}`)]
            .filter(Boolean)
            .join(' · '),
          flag: s.country ?? undefined,
          keywords: [s.lei, s.country, countryName(s.country)].filter(Boolean).join(' '),
        }))}
        required
        {...form.field('supplierId')}
        onChange={(supplierId) => form.set({ supplierId })}
      />

      <ItemPicker idPrefix="request" items={form.values.items} onChange={(items) => form.set({ items })} onDraft={setDraftLeft} />

      <DateField
        label={t('request.due')}
        min={nextDay(dueBase(null))}
        max={maxExtensionDate()}
        hint={t('request.dueHint', { max: formatDate(maxExtensionDate()) })}
        required
        {...form.field('dueDate')}
      />
      <Textarea label={t('request.message')} maxLength={1000} {...form.field('message')} />

      <ErrorAlert error={create.error} ns="onboarding" />
    </div>
    </Modal>
    <DiscardModal open={asking} onKeep={() => setAsking(false)} onDiscard={onClose} />
    {form.data && (
      <ConfirmModal
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={submit}
        tone="primary"
        title={t('request.confirmTitle')}
        confirmLabel={t('request.submit')}
        cancelLabel={t('request.confirmBack')}
        busy={create.isPending}
        busyLabel={t('state.submitting', { ns: 'common' })}
      >
        <dl className="u-fields">
          <dt>{t('request.partner')}</dt>
          <dd>{confirmSupplier && <CompanyName name={confirmSupplier.name} identifierStatus={confirmSupplier.identifierStatus} validity={confirmSupplier.validity} />}</dd>
          <dt>{t('request.selectedTitle', { count: form.data.items.length })}</dt>
          <dd>
            <ul className="u-stack-xs">
              {form.data.items.map((item) => (
                <li key={item.sampleCode ?? item.name}>
                  <DataItemName item={item} />
                  {!item.required && <span className="u-muted"> · {t('request.optional')}</span>}
                </li>
              ))}
            </ul>
          </dd>
          <dt>{t('request.due')}</dt>
          <dd>{formatDate(form.data.dueDate)}</dd>
          {form.data.message.trim() && (
            <>
              <dt>{t('request.message')}</dt>
              <dd className="u-pre">{form.data.message.trim()}</dd>
            </>
          )}
        </dl>
      </ConfirmModal>
    )}
    </>
  );
}
