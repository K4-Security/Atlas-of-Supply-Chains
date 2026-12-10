import { getDashboardSummary } from '@/api/dashboard';
import type { DashboardPeriod } from '@/constants/dashboard';
import { useQuery } from '@tanstack/react-query';

export const dashboardSummaryQueryKey = ['dashboardSummary'] as const;

export const useDashboardSummaryQuery = (period: DashboardPeriod) =>
  useQuery({ queryKey: [...dashboardSummaryQueryKey, period], queryFn: () => getDashboardSummary(period) });
