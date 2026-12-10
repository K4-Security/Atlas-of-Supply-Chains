import { apiRequest } from '@/shared/api/client';
import type { DashboardPeriod } from '@/constants/dashboard';
import { dashboardSummarySchema } from '@/schema/dashboard';

export const getDashboardSummary = (period: DashboardPeriod) =>
  apiRequest(`/dashboard/summary?period=${period}`, { schema: dashboardSummarySchema });
