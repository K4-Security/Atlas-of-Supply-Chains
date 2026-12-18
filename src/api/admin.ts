import type { DashboardPeriod } from '@/constants/dashboard';
import { apiRequest } from '@/shared/api/client';
import {
  adminCompanyDetailSchema,
  adminDashboardSchema,
  adminSearchResultSchema,
  adminSessionSchema,
  adminSummarySchema,
  type AdminSearchCriteria,
} from '@/schema/admin';

/** Reads the operator session; 401 means nobody is signed in and 403 means a company is. */
export const getAdminSession = () =>
  apiRequest('/admin/session', { schema: adminSessionSchema, skipAuthRedirect: true });

export const getAdminDashboard = () => apiRequest('/admin/dashboard', { schema: adminDashboardSchema });

export const getAdminSummary = (period: DashboardPeriod) =>
  apiRequest(`/admin/dashboard/summary?period=${period}`, { schema: adminSummarySchema });

export const searchAdminNetwork = (criteria: AdminSearchCriteria, signal: AbortSignal) => {
  const params = new URLSearchParams();
  if (criteria.name) params.set('name', criteria.name);
  for (const country of criteria.countries) params.append('country', country);
  if (criteria.connectionStatus) params.set('connectionStatus', criteria.connectionStatus);
  return apiRequest(`/admin/network/search?${params}`, {
    schema: adminSearchResultSchema,
    signal,
    skipAuthRedirect: true,
  });
};

export const getAdminCompany = (id: string) =>
  apiRequest(`/admin/companies/${encodeURIComponent(id)}`, { schema: adminCompanyDetailSchema });
