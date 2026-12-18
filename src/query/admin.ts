import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getAdminCompany, getAdminDashboard, getAdminSession, getAdminSummary } from '@/api/admin';
import { logout } from '@/api/auth';
import type { DashboardPeriod } from '@/constants/dashboard';
import type { AdminSession } from '@/schema/admin';
import { ApiError } from '@/shared/api/client';

import { adminQueryKey, adminSessionQueryKey, setAdminSession } from './auth';

/** Returns the operator session, or null when nobody or only a company is signed in. */
export const useAdminSessionQuery = () =>
  useQuery<AdminSession | null>({
    queryKey: adminSessionQueryKey,
    queryFn: async () => {
      try {
        return await getAdminSession();
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
        throw error;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

export const useAdminDashboardQuery = () =>
  useQuery({
    queryKey: [...adminQueryKey, 'dashboard'],
    queryFn: getAdminDashboard,
    placeholderData: keepPreviousData,
  });

/** Totals for the cards. The last period's numbers stay on screen while another period loads. */
export const useAdminSummaryQuery = (period: DashboardPeriod) =>
  useQuery({
    queryKey: [...adminQueryKey, 'dashboard', 'summary', period],
    queryFn: () => getAdminSummary(period),
    placeholderData: keepPreviousData,
  });

export const useAdminCompanyQuery = (id: string | null) =>
  useQuery({
    queryKey: [...adminQueryKey, 'company', id],
    queryFn: () => getAdminCompany(id!),
    enabled: id !== null,
  });

export const useAdminLogoutMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => setAdminSession(queryClient, null),
  });
};
