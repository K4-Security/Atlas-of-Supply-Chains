import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';

import { ROUTES } from '@/shared/config';
import { useIdentityValid, useIdentifierVerified } from '@/hooks/identifier';
import type { CompanyFacets, SearchCompany } from '@/schema/company';
import { useRequestPartnersQuery } from '@/query/company';
import { useCreateDataRequestMutation } from '@/query/onboarding';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { useForm } from '@/shared/hooks/useForm';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { CompanyName } from '@/component/company/CompanyName';
import { CompanyPicker } from '@/component/company/CompanyPicker';
import { GuideNote } from '@/component/guide/GuideNote';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { useFilters, usePeriodGroup } from '@/shared/ui/FilterPanel';
import { Modal } from '@/shared/ui/Modal';
import { StateView } from '@/shared/ui/StateView';
import { DateField } from '@/shared/ui/DateInput';
import { Textarea } from '@/shared/ui/Textarea';
import { useToastStore } from '@/shared/ui/Toast';

import {
  DUE_DEFAULT_DAYS,
  dueAfter,
  dueBase,
  extensionDateIssue,
  isHttpsLink,
  maxExtensionDate,
  nextDay,
  SAMPLE_DATA_ITEMS,
} from '@/constants/onboarding';
import { DataItemName } from '../DataCells';
import { DiscardModal } from '../DiscardModal';
import { ItemPicker, toItemsBody, type RequestItem } from '../ItemPicker';

const requestSchema = z.object({
  supplierId: z.string().min(1, 'validation.required'),
  dueDate: z
    .string()
    .min(1, 'validation.required')
    .refine((v) => !v || extensionDateIssue(v, dueBase(null)) === null, 'validation.dueRange'),
  message: z.string().max(1000),
  items: z
    .array(
      z.object({
        name: z.string(),
        sampleCode: z.enum(SAMPLE_DATA_ITEMS).optional(),
        guideUrl: z.string().refine((v) => !v.trim() || isHttpsLink(v)),
        required: z.boolean(),
      }),
    )
    .min(1, 'validation.required'),
});
type RequestValues = z.infer<typeof requestSchema>;

const canReceive = (c: SearchCompany) =>
  c.relation === 'CONNECTED' && c.identifierStatus === 'VERIFIED' && c.validity === 'VALID';

export function DataRequestForm({
  facets,
  partnerParam,
  presetPartner,
  initialItems,
  again,
  sourceMissing,
  onSent,
  onClose,
}: {
  facets: CompanyFacets;
  partnerParam: string;
  presetPartner: SearchCompany | null;
  initialItems: RequestItem[];
  again: boolean;
  sourceMissing: boolean;
  onSent?: (id: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const [draftLeft, setDraftLeft] = useState(false);
  const [asking, setAsking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const create = useCreateDataRequestMutation();
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  const formatDate = useFormatDate();
  const showToast = useToastStore((s) => s.show);

  const preset = presetPartner && canReceive(presetPartner) ? presetPartner.id : '';
  const initial = (): RequestValues => ({
    supplierId: preset,
    dueDate: dueAfter(DUE_DEFAULT_DAYS),
    message: '',
    items: initialItems,
  });
  const form = useForm(requestSchema, initial, { onEdit: () => create.reset() });
  const dirty = draftLeft || JSON.stringify(form.values) !== JSON.stringify(initial());
  // Confirming replaces the form inside the same dialog; the form stays mounted so nothing typed is lost.
  const confirmed = confirming ? form.data : null;
  const asks = dirty || Boolean(confirmed);
  const close = () => (asks ? setAsking(true) : onClose());
  const confirmRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const wasConfirming = useRef(false);
  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
    else if (wasConfirming.current) {
      submitRef.current?.focus();
      errorRef.current?.scrollIntoView({ block: 'nearest' });
    }
    wasConfirming.current = confirming;
  }, [confirming]);
  const expiredSuppliers = facets.identifier.EXPIRED ?? 0;
  const countryName = useCountryName();
  const countries = Object.entries(facets.country)
    .sort(([a, m], [b, n]) => n - m || a.localeCompare(b))
    .map(([code]) => code);
  const periodGroup = usePeriodGroup(t('request.filter.connectedAt'));
  const filters = useFilters<SearchCompany>([
    { key: 'view', label: t('request.filter.view'), options: [{ value: 'noOpen', label: t('request.filter.noOpen') }] },
    {
      key: 'country',
      label: t('request.filter.country'),
      kind: 'search',
      options: countries.map((c) => ({ value: c, label: countryName(c) ?? c, flag: c })),
    },
    periodGroup,
  ]);
  const [term, setTerm] = useState('');
  const keyword = term.toLowerCase();
  const period = filters.values.period?.[0] ?? '';
  const found = useRequestPartnersQuery(
    {
      q: term,
      // Country names exist only in the reader's language, so the matching codes go along with the term.
      termCountries: keyword ? countries.filter((c) => `${c} ${countryName(c)}`.toLowerCase().includes(keyword)) : [],
      countries: filters.values.country ?? [],
      period: period === '~' ? '' : period,
      noOpenRequest: Boolean(filters.values.view?.length),
    },
    Boolean(facets.identifier.VERIFIED),
  );
  const pages = found.data?.pages ?? [];
  // A connection made while paging shifts the pages, which can repeat a company.
  const pickable = [...new Map(pages.flatMap((page) => page.items).map((s) => [s.id, s])).values()];
  const [chosen, setChosen] = useState<SearchCompany | null>(preset ? presetPartner : null);
  const supplier =
    chosen && chosen.id === form.values.supplierId ? (pickable.find((s) => s.id === chosen.id) ?? chosen) : null;
  const toPicker = (s: SearchCompany) => ({
    id: s.id,
    name: s.name,
    identifierStatus: s.identifierStatus,
    validity: s.validity,
    detail: [
      s.partnerRelation && t(`request.side.${s.partnerRelation}`),
      countryName(s.country),
      s.did,
      s.relationAt && t('request.connectedAt', { date: formatDate(s.relationAt) }),
      s.data.stage && t(`stage.${s.data.stage}`),
    ]
      .filter(Boolean)
      .join(' · '),
    flag: s.country ?? undefined,
  });

  // A sent request keeps the buttons busy until the form closes, so Send never flashes back on in between.
  const sending = create.isPending || create.isSuccess;

  const submit = () => {
    if (!form.data || sending || blocksSubmit(create.error)) return;
    const { supplierId, dueDate, message, items: list } = form.data;
    const company = supplier?.name ?? '';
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

  // The first condition that keeps a request from being sent; a form already being filled in stays open.
  const ownInvalid = !identifierVerified || !identityValid;
  if (!asks && (ownInvalid || !facets.identifier.VERIFIED)) {
    const missing = ownInvalid ? 'own' : Object.keys(facets.identifier).length > 0 ? 'partnerInvalid' : 'noPartner';
    const href = { own: ROUTES.myCompany, partnerInvalid: ROUTES.connectionRequests, noPartner: ROUTES.companySearch }[
      missing
    ];
    return (
      <Modal open onClose={onClose} title={t('request.title')} closeLabel={tCommon('action.close')} size="wide">
        <div className="u-text">
          <StateView
            title={t(`request.need.${missing}.title`)}
            description={t(`request.need.${missing}.body`)}
            actions={
              <ButtonLink href={href} onClick={onClose}>
                {t(`request.need.${missing}.action`)}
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
        onAsk={asks ? () => setAsking(true) : undefined}
        title={t(confirmed ? 'request.confirmTitle' : 'request.title')}
        closeLabel={tCommon('action.close')}
        size="wide"
        busy={sending}
        footer={
          confirmed ? (
            <>
              <Button key="back" variant="tertiary" onClick={() => setConfirming(false)} disabled={sending}>
                {t('request.confirmBack')}
              </Button>
              {/* It sits where the form's button was, so the second click of a double-click must not send. */}
              <Button key="send" onClick={(e) => e.detail < 2 && submit()} disabled={sending}>
                {sending ? tCommon('state.submitting') : t('request.submit')}
              </Button>
            </>
          ) : (
            <>
              <Button variant="tertiary" onClick={close} disabled={sending}>
                {t('request.cancel')}
              </Button>
              <Button
                disabled={sending || blocksSubmit(create.error)}
                disabledReason={
                  !identifierVerified
                    ? t('common.ownVerificationRequired')
                    : !identityValid
                      ? t('common.ourExpired')
                      : draftLeft
                        ? t('request.draftLeft')
                        : !form.isValid
                          ? tCommon('action.finishRequired')
                          : null
                }
                ref={submitRef}
                onClick={() => form.data && setConfirming(true)}
              >
                {t('request.submit')}
              </Button>
            </>
          )
        }
      >
        {confirmed && (
          <div ref={confirmRef} tabIndex={-1}>
            <dl className="u-fields">
              <dt>{t('request.partner')}</dt>
              <dd>
                {supplier && (
                  <CompanyName
                    name={supplier.name}
                    identifierStatus={supplier.identifierStatus}
                    validity={supplier.validity}
                  />
                )}
              </dd>
              <dt>{t('request.selectedTitle', { count: confirmed.items.length })}</dt>
              <dd>
                <ul className="u-stack-xs">
                  {confirmed.items.map((item) => (
                    <li key={item.sampleCode ?? item.name}>
                      <DataItemName item={item} />
                      {!item.required && <span className="u-muted"> · {t('request.optional')}</span>}
                    </li>
                  ))}
                </ul>
              </dd>
              <dt>{t('request.due')}</dt>
              <dd>{formatDate(confirmed.dueDate)}</dd>
              {confirmed.message.trim() && (
                <>
                  <dt>{t('request.message')}</dt>
                  <dd className="u-pre">{confirmed.message.trim()}</dd>
                </>
              )}
            </dl>
          </div>
        )}
        <div hidden={Boolean(confirmed)}>
          <div className="u-stack-lg u-text">
            {again ? (
              <p className="u-notice">{t('request.againNote')}</p>
            ) : (
              <GuideNote step="request">{t('request.guide')}</GuideNote>
            )}
            {sourceMissing && <Alert tone="warning">{t('request.sourceMissing')}</Alert>}
            {partnerParam && !preset && <Alert tone="warning">{t('request.partnerMissing')}</Alert>}
            <CompanyPicker
              label={t('request.partner')}
              hint={[
                pages[0] && t('request.partnerHint', { count: pages[0].total }),
                expiredSuppliers > 0 && t('request.expiredPartners', { count: expiredSuppliers }),
              ]
                .filter(Boolean)
                .join(' ')}
              placeholder={t('request.partnerPlaceholder')}
              filters={filters}
              companies={pickable.map(toPicker)}
              search={{
                term,
                onSearch: setTerm,
                pending: found.isPending || found.isPlaceholderData,
                error: found.isError && !found.data ? t('request.partnerFailed') : undefined,
                selected: supplier && toPicker(supplier),
                hasMore: found.hasNextPage,
                onMore: () => {
                  if (!found.isFetching) void found.fetchNextPage();
                },
              }}
              required
              {...form.field('supplierId')}
              onChange={(supplierId) => {
                setChosen(pickable.find((s) => s.id === supplierId) ?? null);
                form.set({ supplierId });
              }}
            />

            <ItemPicker
              idPrefix="request"
              items={form.values.items}
              onChange={(items) => form.set({ items })}
              onDraft={setDraftLeft}
            />

            <DateField
              label={t('request.due')}
              min={nextDay(dueBase(null))}
              max={maxExtensionDate()}
              hint={t('request.dueHint', { max: formatDate(maxExtensionDate()) })}
              required
              {...form.field('dueDate')}
            />
            <Textarea label={t('request.message')} maxLength={1000} {...form.field('message')} />

            {create.error && (
              <div ref={errorRef}>
                <ErrorAlert error={create.error} ns="onboarding" />
              </div>
            )}
          </div>
        </div>
      </Modal>
      <DiscardModal open={asking} onKeep={() => setAsking(false)} onDiscard={onClose} />
    </>
  );
}
