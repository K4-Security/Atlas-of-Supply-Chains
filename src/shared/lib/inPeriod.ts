export const FILTER_PERIODS = ['1m', '3m', '6m'] as const;
const PERIOD_DAYS: Record<string, number> = { '1m': 30, '3m': 91, '6m': 182 } satisfies Record<(typeof FILTER_PERIODS)[number], number>;
const pad = (n: number) => String(n).padStart(2, '0');

/** Checks a rolling day window or an inclusive date range. `useUTC` controls the date boundaries for ranges. */
export const inPeriod = (iso: string | null | undefined, period: string, useUTC = false) => {
  if (!iso) return false;
  if (period.includes('~')) {
    const [from, to] = period.split('~');
    const d = new Date(iso);
    const day = useUTC ? d.toISOString().slice(0, 10) : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return (!from || day >= from) && (!to || day <= to);
  }
  return Date.parse(iso) >= Date.now() - (PERIOD_DAYS[period] ?? Infinity) * 86_400_000;
};
