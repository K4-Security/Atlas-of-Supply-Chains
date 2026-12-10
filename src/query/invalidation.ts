import type { QueryClient } from '@tanstack/react-query';

import { meQueryKey } from '@/query/auth';
import { companyDetailQueryKey, companySearchQueryKey, myCompanyQueryKey } from '@/query/company';
import { dashboardSummaryQueryKey } from '@/query/dashboard';
import { supplyNetworkQueryKey } from '@/query/network';
import { notificationsQueryKey } from '@/query/notification';

/** Invalidates session and company data plus views that depend on identifier validity. */
export const refreshIdentifierViews = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries({ queryKey: meQueryKey });
  void queryClient.invalidateQueries({ queryKey: myCompanyQueryKey });
  refreshRelations(queryClient);
};

/** Invalidates company, network, request, notification, and other relationship views after shared state changes. */
export const refreshRelations = (queryClient: QueryClient) => {
  for (const queryKey of [['connections'], companySearchQueryKey, companyDetailQueryKey, supplyNetworkQueryKey, dashboardSummaryQueryKey, notificationsQueryKey, ['dataRequests']]) {
    void queryClient.invalidateQueries({ queryKey });
  }
};
