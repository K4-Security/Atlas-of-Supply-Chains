'use client';

import { useSyncExternalStore } from 'react';

import type { CompanySearchParams } from '@/api/company';
import { useMeQuery } from '@/query/auth';
import { useCompanySearchQuery } from '@/query/company';
import { useSupplyNetworkQuery } from '@/query/network';
import type { SupplyNetwork } from '@/schema/network';
import { useDataRequestsPageQuery } from '@/query/onboarding';

import { isIdentityVerified } from '@/constants/identifier';
import type { GuideStep } from '@/constants/guide';
import { TUTORIAL_PARTNER } from '@/constants/demo';
import { readClosedHints, readGuideSeen, subscribeGuide } from '@/lib/guide/storage';

/** The step the user last closed the dropdown on, or undefined before the browser storage can be read. */
export function useGuideSeen(userId: string | undefined): string | null | undefined {
  return useSyncExternalStore(
    subscribeGuide,
    () => (userId ? readGuideSeen(userId) : undefined),
    () => undefined,
  );
}

/** The hints closed in this tab, joined by commas, or undefined before the browser storage can be read. */
export function useClosedHints(userId: string): string | undefined {
  return useSyncExternalStore(
    subscribeGuide,
    () => readClosedHints(userId),
    () => undefined,
  );
}

export type GuideProgress = {
  /** The first step not done yet, or null when every step is done. */
  step: GuideStep | null;
  /** Name of a company that has not answered your connection request yet. */
  pendingSent: string | null;
  /** Connection requests waiting for your answer. */
  pendingReceived: number;
};

const ANY_SENT_QUERY = new URLSearchParams({ page: '0', pageSize: '1' }).toString();
// The guide sits in the layout and never remounts, so it polls while another company still has to answer.
const ANSWER_POLL_MS = 15_000;

/** Direct relationships, the same rule as the map: a disconnected one counts as none. */
const directOf = (network: SupplyNetwork | undefined) =>
  (network?.nodes ?? []).filter((n) => n.tier === 1 && n.direct && !n.direct.disconnected);
const waitsOnAnswer = (network: SupplyNetwork | undefined) => {
  const direct = directOf(network);
  return !direct.some((n) => n.direct?.status === 'CONNECTED') && direct.some((n) => n.direct?.status === 'REQUESTED');
};

/** Any request ever sent counts, open or closed. */
const hasSent = (sent: { total: number; counts?: Record<string, number> }) =>
  Object.values(sent.counts ?? {}).some((count) => count > 0) || sent.total > 0;

export type GuideState = { progress: GuideProgress | null; retry: (() => void) | null };

// A read that failed before any data arrived leaves the step unknown, so the guide reports it rather than guessing.
export function useGuideState(): GuideState {
  const { data: me } = useMeQuery();
  const network = useSupplyNetworkQuery({ refetchInterval: (data) => (waitsOnAnswer(data) ? ANSWER_POLL_MS : false) });
  const sent = useDataRequestsPageQuery('sent', ANY_SENT_QUERY);
  const loading = { progress: null, retry: null };
  if (!me) return loading;
  if (!isIdentityVerified(me.company.identifierStatus, me.company.validity))
    return { progress: { step: 'verify', pendingSent: null, pendingReceived: 0 }, retry: null };
  if (!network.data) return network.isError ? { progress: null, retry: () => void network.refetch() } : loading;
  const direct = directOf(network.data);
  const connected = direct.some((n) => n.direct?.status === 'CONNECTED');
  const requested = direct.filter((n) => n.direct?.status === 'REQUESTED');
  if (!connected) {
    return {
      progress: {
        step: 'connect',
        pendingSent: requested.find((n) => n.direct?.direction === 'SENT')?.name ?? null,
        pendingReceived: requested.filter((n) => n.direct?.direction === 'RECEIVED').length,
      },
      retry: null,
    };
  }
  if (!sent.data) return sent.isError ? { progress: null, retry: () => void sent.refetch() } : loading;
  return {
    progress: { step: hasSent(sent.data) ? null : 'request', pendingSent: null, pendingReceived: 0 },
    retry: null,
  };
}

/** The company of the newest data request you sent, for the guide's closing note. */
export function useLatestSentCompany(): string | null {
  const sent = useDataRequestsPageQuery('sent', ANY_SENT_QUERY);
  return sent.data?.items[0]?.company.name ?? null;
}

const PARTNER_SEARCH: CompanySearchParams = { q: TUTORIAL_PARTNER.name, field: 'ALL', identifier: [], relation: [] };

// The demo partner is optional, so the guide can also point users to company search.
export function useTutorialPartner(enabled: boolean) {
  const { data: me } = useMeQuery();
  const search = useCompanySearchQuery(PARTNER_SEARCH, enabled);
  return Boolean(me && me.company.id !== TUTORIAL_PARTNER.id && search.data?.some((c) => c.id === TUTORIAL_PARTNER.id));
}

const WAITING_RECEIVED_QUERY = new URLSearchParams({
  tab: 'open',
  stage: 'REQUESTED',
  page: '0',
  pageSize: '1',
}).toString();

export function useWaitingReceived(): number {
  const received = useDataRequestsPageQuery('received', WAITING_RECEIVED_QUERY);
  return received.data?.total ?? 0;
}
