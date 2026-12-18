'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { REQUEST_STAGE } from '@/constants/onboarding';
import { useDataRequestQuery } from '@/query/onboarding';
import type { DataRequest } from '@/schema/onboarding';
import type { useListState } from '@/shared/hooks/useListState';
import { isGone } from '@/shared/lib/errorCause';
import { useFilters, usePeriodGroup, type FilterValues } from '@/shared/ui/FilterPanel';

const DUE = ['OVERDUE', 'SOON', 'LATER'] as const;
export const DATA_FILTER_KEYS = ['stage', 'due', 'period', 'company'] as const;

/** Binds the supplied filter store to the localized request filters. */
export function useDataRequestFilters(store: { values: FilterValues; set: (values: FilterValues) => void }) {
  const t = useTranslations('onboarding');
  const periodGroup = usePeriodGroup(t('filter.requestedAt'));
  return useFilters<DataRequest>(
    [
      {
        key: 'stage',
        label: t('common.stage'),
        options: REQUEST_STAGE.map((s) => ({ value: s, label: t(`stage.${s}`) })),
      },
      { key: 'due', label: t('filter.dueLabel'), options: DUE.map((d) => ({ value: d, label: t(`filter.due.${d}`) })) },
      periodGroup,
    ],
    {},
    store,
  );
}

/** Returns a translated blocking reason for an unverified or expired partner, otherwise null. */
export function usePartnerReason(company: DataRequest['company'] | undefined): string | null {
  const t = useTranslations('onboarding');
  if (!company) return null;
  if (company.identifierStatus !== 'VERIFIED') return t('common.partnerVerificationRequired');
  return company.validity === 'VALID' ? null : t('common.partnerExpired');
}

/** Coordinates URL focus with local request selection. Clearing the selection also clears focus and item from the URL. */
export function useRequestSelection({
  focus: focusId,
  item,
  set,
}: Pick<ReturnType<typeof useListState>, 'focus' | 'item' | 'set'>) {
  const [selectedId, setSelectedId] = useState(focusId);
  const [syncedFocus, setSyncedFocus] = useState(focusId);
  // Apply new deep-link focus before commit so the previous selection is not rendered for that link.
  if (syncedFocus !== focusId) {
    setSyncedFocus(focusId);
    if (focusId) setSelectedId(focusId);
  }

  const itemsRef = useRef<HTMLDivElement>(null);
  const one = useDataRequestQuery(selectedId);
  const selected = (!isGone(one.error) && one.data) || null;

  useEffect(() => {
    if (selectedId && selectedId !== focusId)
      itemsRef.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  }, [selectedId, focusId]);

  const clearSelected = () => {
    setSelectedId(null);
    set({ focus: null, item: null });
  };
  const toggle = (id: string) => setSelectedId((current) => (current === id ? null : id));

  return { focus: { id: focusId, item }, selectedId, selected, itemsRef, one, clearSelected, toggle };
}
