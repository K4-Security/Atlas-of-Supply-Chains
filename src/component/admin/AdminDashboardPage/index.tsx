'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent, type Ref } from 'react';
import { useFormatter, useTranslations } from 'next-intl';

import { searchAdminNetwork } from '@/api/admin';
import { AdminNetworkMap, type AdminCanvasHandle } from '@/component/admin/AdminNetworkMap';
import { analyzeGraph, layoutNetwork } from '@/lib/admin/graph';
import { adminConnectionStatusSchema, type AdminSearchCriteria, type AdminSearchResult } from '@/schema/admin';
import { useAdminDashboardQuery } from '@/query/admin';
import { DASHBOARD_PERIODS, type DashboardPeriod } from '@/constants/dashboard';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { isComposingKey } from '@/shared/lib/ime';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { FilterPanel, FilterToggle, useFilterPanelId, useFilters, type FilterValues } from '@/shared/ui/FilterPanel';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Select } from '@/shared/ui/Select';
import { Spinner } from '@/shared/ui/Spinner';
import { StateView } from '@/shared/ui/StateView';
import { TextField } from '@/shared/ui/TextField';

import { AdminHeader } from './AdminHeader';
import { AdminKpis } from './AdminKpis';
import { CompanyDetail } from './CompanyDetail';
import { CompanyTable } from './CompanyTable';
import styles from './AdminDashboardPage.module.css';

const ZOOM_STEP = 1.25;

type SearchRequest = { criteria: AdminSearchCriteria; fit: boolean; startedAt: number };
type SearchOutcome = { request: SearchRequest; result: AdminSearchResult | null; error: unknown };

function MapSearch({
  formRef,
  onSearch,
  onReset,
}: {
  formRef: Ref<HTMLFormElement>;
  onSearch: (name: string) => void;
  onReset: () => void;
}) {
  const t = useTranslations('admin');
  const composing = useRef(false);
  const [hasValue, setHasValue] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(String(new FormData(event.currentTarget).get('companyName') ?? ''));
  };

  return (
    <form ref={formRef} className={styles.search} onSubmit={submit} onReset={() => setHasValue(false)}>
      <div className={styles.searchInput}>
        <TextField
          label={t('map.search')}
          hideLabel
          placeholder={t('map.searchPlaceholder')}
          type="search"
          name="companyName"
          onInput={(event) => setHasValue(Boolean(event.currentTarget.value))}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (composing.current || isComposingKey(event))) event.preventDefault();
          }}
        />
        {hasValue && (
          <Button
            type="button"
            variant="unstyled"
            className={styles.searchClear}
            aria-label={t('map.clearSearch')}
            onClick={(event) => {
              const input = event.currentTarget.form?.elements.namedItem('companyName');
              onReset();
              if (input instanceof HTMLInputElement) input.focus();
            }}
          >
            ×
          </Button>
        )}
      </div>
      <Button type="submit" size="small">
        {t('map.searchSubmit')}
      </Button>
    </form>
  );
}

export function AdminDashboardPage() {
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const dashboard = useAdminDashboardQuery();
  const [period, setPeriod] = useState<DashboardPeriod>('6m');

  return (
    <div className={styles.page}>
      <AdminHeader />
      <main className={styles.main}>
        <div className={styles.titleRow}>
          <div>
            <h1 className={styles.title}>{t('page.title')}</h1>
            <p className={styles.description}>{t('page.description')}</p>
          </div>
          <PeriodControl generatedAt={dashboard.data?.generatedAt} period={period} onPeriod={setPeriod} />
        </div>
        {dashboard.data ? (
          <Dashboard data={dashboard.data} period={period} />
        ) : dashboard.error ? (
          <ErrorState error={dashboard.error} ns="admin" onRetry={() => void dashboard.refetch()} />
        ) : (
          <Spinner label={tCommon('state.loading')} />
        )}
        {dashboard.data && dashboard.error && (
          <ErrorState error={dashboard.error} ns="admin" onRetry={() => void dashboard.refetch()} />
        )}
      </main>
    </div>
  );
}

function PeriodControl({
  generatedAt,
  period,
  onPeriod,
}: {
  generatedAt?: string;
  period: DashboardPeriod;
  onPeriod: (p: DashboardPeriod) => void;
}) {
  const t = useTranslations('admin');
  const tDashboard = useTranslations('dashboard');
  const format = useFormatter();
  return (
    <div className={styles.refresh}>
      <span>
        {generatedAt &&
          t('page.updatedAt', {
            time: format.dateTime(new Date(generatedAt), { dateStyle: 'medium', timeStyle: 'short' }),
          })}
      </span>
      <Select
        label={tDashboard('period.label')}
        hideLabel
        options={DASHBOARD_PERIODS.map((p) => ({ value: p, label: tDashboard(`period.${p}`) }))}
        value={period}
        onChange={(e) => onPeriod(e.target.value as DashboardPeriod)}
      />
    </div>
  );
}

function Dashboard({ data, period }: { data: Parameters<typeof analyzeGraph>[0]; period: DashboardPeriod }) {
  const t = useTranslations('admin');
  const countryName = useCountryName();
  const graph = useMemo(() => analyzeGraph(data), [data]);
  const layout = useMemo(() => layoutNetwork(graph), [graph]);
  const canvas = useRef<AdminCanvasHandle>(null);
  const focusFrame = useRef(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const confirmedName = useRef('');
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const currentRequest = useRef<SearchRequest | null>(null);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [showRequests, setShowRequests] = useState(true);
  const panelId = useFilterPanelId();

  const countries = useMemo(
    () =>
      [...new Set([...graph.companies.values()].map((c) => c.country).filter((c): c is string => Boolean(c)))]
        .map((code) => ({ value: code, label: countryName(code) ?? code, flag: code }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [graph, countryName],
  );
  const runSearch = (name: string, values: FilterValues, fit = true) => {
    cancelAnimationFrame(focusFrame.current);
    confirmedName.current = name.trim();
    const next = {
      criteria: {
        name: confirmedName.current,
        countries: values.country ?? [],
        connectionStatus: adminConnectionStatusSchema.safeParse(values.link?.[0]).data,
      },
      fit,
      startedAt: performance.now(),
    };
    currentRequest.current = next;
    setRequest(next);
    if (!next.criteria.name && !next.criteria.countries.length && !next.criteria.connectionStatus) setOutcome(null);
    setSelectedId(null);
  };

  const filters = useFilters<string>(
    [
      { key: 'country', label: t('map.country'), kind: 'search', options: countries },
      {
        key: 'link',
        label: t('map.link'),
        kind: 'single',
        options: [
          { value: 'CONNECTED', label: t('map.linkConnected', { count: graph.stats.connected }) },
          { value: 'ISOLATED', label: t('map.linkIsolated', { count: graph.stats.isolated }) },
        ],
      },
    ],
    {},
    {
      values: filterValues,
      set: (values) => {
        setFilterValues(values);
        runSearch(confirmedName.current, values);
      },
    },
  );

  const allIds = useMemo(
    () =>
      [...graph.companies.keys()].sort((a, b) =>
        graph.companies.get(a)!.name.localeCompare(graph.companies.get(b)!.name),
      ),
    [graph],
  );
  const filtered = Boolean(
    request && (request.criteria.name || request.criteria.countries.length || request.criteria.connectionStatus),
  );
  useEffect(() => {
    if (!filtered || !request) return;
    const controller = new AbortController();
    const isCurrent = () => !controller.signal.aborted && currentRequest.current === request;
    void searchAdminNetwork(request.criteria, controller.signal)
      .then((result) => {
        if (isCurrent()) setOutcome({ request, result, error: null });
      })
      .catch((error: unknown) => {
        if (isCurrent()) setOutcome({ request, result: null, error });
      });
    return () => controller.abort();
  }, [filtered, request]);

  const result = outcome?.request === request ? outcome?.result : null;
  const error = outcome?.request === request ? outcome?.error : null;
  const pending = filtered && outcome?.request !== request;
  const displayedResult = pending ? outcome?.result : result;
  const matchedIds = useMemo(() => {
    if (!filtered || (pending && !displayedResult)) return allIds;
    const ids = new Set(displayedResult?.matchedIds);
    return allIds.filter((id) => ids.has(id));
  }, [allIds, displayedResult, filtered, pending]);
  const partnerIds = useMemo(
    () => new Set(displayedResult?.partnerIds.filter((id) => graph.companies.has(id))),
    [graph, displayedResult],
  );
  const visibleIds = useMemo(() => new Set([...matchedIds, ...partnerIds]), [matchedIds, partnerIds]);
  const fitRequest = useMemo(
    () =>
      request?.fit && (!filtered || result)
        ? {
            ids: [...visibleIds],
            startedAt: request.startedAt,
            token: request,
          }
        : null,
    [filtered, request, result, visibleIds],
  );
  const selected = selectedId && visibleIds.has(selectedId) ? selectedId : null;

  const clearConditions = (fit = true) => {
    form.current?.reset();
    setFilterValues({});
    runSearch('', {}, fit);
  };

  const select = (id: string | null) => {
    cancelAnimationFrame(focusFrame.current);
    if (id && !visibleIds.has(id)) clearConditions(false);
    setSelectedId(id);
    if (id) {
      focusFrame.current = requestAnimationFrame(() => {
        focusFrame.current = requestAnimationFrame(() =>
          canvas.current?.focus(id, document.getElementById('admin-detail')?.getBoundingClientRect().left),
        );
      });
    }
  };

  if (graph.stats.total === 0) {
    return (
      <>
        <AdminKpis period={period} />
        <StateView title={t('map.noCompaniesTitle')} description={t('map.noCompaniesDescription')} />
      </>
    );
  }

  const noLinks = graph.links.length === 0;
  const results = (
    <CompanyTable
      graph={graph}
      ids={matchedIds}
      caption={t(filtered ? 'list.searchTitle' : 'list.allTitle')}
      selectedId={selected}
      onSelect={select}
    />
  );
  const reset = (
    <Button variant="tertiary" size="small" onClick={() => clearConditions()}>
      {t('map.fit')}
    </Button>
  );

  return (
    <>
      <AdminKpis period={period} />
      <div className={styles.content}>
        <section className={styles.section} aria-labelledby="admin-map-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="admin-map-title" className={styles.sectionTitle}>
                {t('map.title')}
              </h2>
              <p className={styles.sectionHint}>{t('map.description')}</p>
            </div>
          </div>

          {noLinks && (
            <StateView
              title={t('map.noLinksTitle')}
              description={t('map.noLinksDescription', { count: graph.stats.total })}
            />
          )}
          <div className={styles.toolbar}>
            <div className={styles.toolbarStart}>
              <MapSearch
                formRef={form}
                onSearch={(name) => runSearch(name, filterValues)}
                onReset={() => clearConditions()}
              />
              <FilterToggle filters={filters} panelId={panelId} showLabel />
            </div>
            <div className={styles.controls}>
              {!noLinks && (
                <>
                  <Checkbox
                    label={t('map.showRequests')}
                    checked={showRequests}
                    onChange={(e) => setShowRequests(e.target.checked)}
                  />
                  <Button
                    variant="tertiary"
                    size="small"
                    aria-label={t('map.zoomOut')}
                    title={t('map.zoomOut')}
                    onClick={() => canvas.current?.zoomBy(1 / ZOOM_STEP)}
                  >
                    −
                  </Button>
                  <Button
                    variant="tertiary"
                    size="small"
                    aria-label={t('map.zoomIn')}
                    title={t('map.zoomIn')}
                    onClick={() => canvas.current?.zoomBy(ZOOM_STEP)}
                  >
                    +
                  </Button>
                </>
              )}
              {reset}
            </div>
          </div>
          <FilterPanel filters={filters} id={panelId} />
          {error != null && (
            <ErrorState error={error} ns="admin" onRetry={() => runSearch(confirmedName.current, filterValues)} />
          )}
          {pending && (
            <p role="status" className={styles.notice}>
              {t('map.searching')}
            </p>
          )}
          {!noLinks && (
            <>
              <AdminNetworkMap
                ref={canvas}
                graph={graph}
                layout={layout}
                visibleIds={visibleIds}
                partnerIds={partnerIds}
                fitRequest={fitRequest}
                showRequests={showRequests}
                selectedId={selected}
                onSelect={select}
              />
              {!pending && error == null && (
                <p className={styles.status} aria-live="polite">
                  <span>
                    {filtered
                      ? t('map.filtered', { shown: matchedIds.length, total: graph.stats.total })
                      : t('map.allShown', { count: graph.stats.total })}
                  </span>
                  {partnerIds.size > 0 && <span>{t('map.partnersShown', { count: partnerIds.size })}</span>}
                  {graph.stats.isolated > 0 && <span>{t('map.isolatedNote', { count: graph.stats.isolated })}</span>}
                </p>
              )}
            </>
          )}
          {!pending && error == null && (filtered || noLinks) && results}
        </section>
        {selected && <CompanyDetail key={selected} graph={graph} id={selected} onSelect={select} />}
      </div>
    </>
  );
}
