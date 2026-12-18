'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { DisclosureSelect } from '@/component/company/DisclosureSelect';
import { useMyCompanyQuery, useSetDisclosureMutation } from '@/query/company';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Page } from '@/layout/Page';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Modal } from '@/shared/ui/Modal';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusChip } from '@/shared/ui/StatusChip';
import { useToastStore } from '@/shared/ui/Toast';
import { UrlParams, type FocusParams } from '@/shared/ui/UrlParams';
import { IdentifierHistoryTable, IdentityVerification } from '@/component/identifier/VerificationPage';

import { businessNumberRule } from '@/lib/company/businessNumber';
import { formatBusinessNumber } from '@/constants/company';
import { toDateInput, type MyCompany } from '@/schema/company';
import { EditForm } from './CompanyEditForm';
import { CancelRegistration } from './CancelRegistration';
import styles from './CompanyInfoPage.module.css';

export function CompanyInfoPage() {
  const t = useTranslations('company');
  const tIdentifier = useTranslations('identifier');
  const query = useMyCompanyQuery();
  const [editing, setEditing] = useState(false);
  const [focus, setFocus] = useState<FocusParams>({ id: null, item: null });
  const [historyOpen, setHistoryOpen] = useState(false);
  // A notification link to one identifier check (?focus=<id>) opens the history with that run highlighted.
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  if (focus.id && openedFor !== focus.id) {
    setOpenedFor(focus.id);
    setHistoryOpen(true);
  }
  useEffect(() => () => setEditing(false), []);

  return (
    <Page title={t('info.title')} description={t('info.description')}>
      <UrlParams onChange={setFocus} />
      <Card
        title={t('info.identifyTitle')}
        actions={
          <Button variant="link" onClick={() => setHistoryOpen(true)}>
            {tIdentifier('page.historyOpen')}
          </Button>
        }
      >
        <IdentityVerification />
      </Card>
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={tIdentifier('page.historyTitle')}
        size="wide"
      >
        <IdentifierHistoryTable highlightKey={focus.id} />
      </Modal>
      <Card
        title={t('info.basicTitle')}
        actions={
          !editing &&
          query.data && (
            <Button variant="tertiary" onClick={() => setEditing(true)}>
              {t('info.edit')}
            </Button>
          )
        }
      >
        <QueryState query={query} ns="company" skeleton={<Skeleton variant="fields" rows={6} />}>
          {(company) =>
            editing ? <EditForm company={company} onClose={() => setEditing(false)} /> : <BasicInfo company={company} />
          }
        </QueryState>
      </Card>

      <Card title={t('disclosure.title')}>
        <QueryState query={query} ns="company" skeleton={<Skeleton variant="fields" rows={1} />}>
          {(company) => <DisclosureSetting company={company} />}
        </QueryState>
      </Card>

      <CancelRegistration />
    </Page>
  );
}

function DisclosureSetting({ company }: { company: MyCompany }) {
  const t = useTranslations('company');
  const tConnection = useTranslations('connection');
  const save = useSetDisclosureMutation();
  const showToast = useToastStore((s) => s.show);
  return (
    <div className="u-stack-sm">
      <p className="u-small u-muted">{t('disclosure.description')}</p>
      <DisclosureSelect
        value={save.isPending ? save.variables : company.disclosure}
        disabled={save.isPending}
        hint={t(company.disclosure ? 'disclosure.hint' : 'disclosure.unsetHint')}
        onChange={(value) =>
          save.mutate(value, {
            onSuccess: () => showToast(t('disclosure.saved', { value: tConnection(`disclosure.option.${value}`) })),
          })
        }
      />
      <ErrorAlert error={save.error} ns="company" />
    </div>
  );
}

function BasicInfo({ company }: { company: MyCompany }) {
  const t = useTranslations('company');
  const formatDate = useFormatDate();
  const country = useCountryName()(company.country);
  const vat = company.country && businessNumberRule(company.country)?.source === 'VIES';
  const businessVerified = company.businessCheck?.result === 'VERIFIED';
  return (
    <div className="u-stack-sm">
      {(!company.country || !company.businessNumber || !company.address) && (
        <p className="u-small u-muted">{t('info.optionalDetails')}</p>
      )}
      <dl className={styles.basicFields}>
        <dt>{t('registration.field.name')}</dt>
        <dd>{company.name}</dd>
        <dt>{t('registration.field.country')}</dt>
        <dd>{country ?? '—'}</dd>
        <dt>{t(vat ? 'registration.field.vatNumber' : 'registration.field.businessNumber')}</dt>
        <dd>
          {company.businessNumber
            ? company.country === 'KR'
              ? formatBusinessNumber(company.businessNumber)
              : company.businessNumber
            : '—'}
        </dd>
        {company.country === 'KR' && (
          <>
            <dt>{t('registration.field.representativeName')}</dt>
            <dd>{company.representativeName ?? '—'}</dd>
            <dt>{t('registration.field.openingDate')}</dt>
            <dd>{toDateInput(company.openingDate) || '—'}</dd>
            <dt>{t('businessCheck.title')}</dt>
            <dd>
              {company.businessCheck ? (
                <span className="u-inline">
                  <StatusChip tone={businessVerified ? 'success' : 'danger'}>
                    {t(`businessCheck.result.${company.businessCheck.result}`)}
                  </StatusChip>
                  <span className="u-small u-muted">{formatDate(company.businessCheck.checkedAt)}</span>
                </span>
              ) : (
                t('businessCheck.none')
              )}
            </dd>
          </>
        )}
        <dt>{t('registration.field.address')}</dt>
        <dd>{[company.address, company.addressDetail].filter(Boolean).join(' ') || '—'}</dd>
        <dt>{t('info.registeredAt')}</dt>
        <dd>{formatDate(company.registeredAt)}</dd>
      </dl>
    </div>
  );
}
