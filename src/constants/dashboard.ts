export const DASHBOARD_PERIODS = ['6m', '3m', '1m'] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

export const SUPPLY_OVERVIEW = ['CONNECTED', 'INDIRECT', 'REQUESTED', 'REJECTED'] as const;
export type SupplyOverview = (typeof SUPPLY_OVERVIEW)[number];

export const KPI_KEYS = ['verified', 'connected', 'onboardingDone'] as const;
