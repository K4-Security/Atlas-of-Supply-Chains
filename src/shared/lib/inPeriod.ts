export const FILTER_PERIODS = ['1m', '3m', '6m'] as const;
const PERIOD_DAYS: Record<string, number> = { '1m': 30, '3m': 91, '6m': 182 } satisfies Record<
  (typeof FILTER_PERIODS)[number],
  number
>;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** Checks a rolling day window or an inclusive date range, whose days are Korean unless `useUTC` is set. */
export const inPeriod = (iso: string | null | undefined, period: string, useUTC = false) => {
  if (!iso) return false;
  if (period.includes('~')) {
    const [from, to] = period.split('~');
    const day = new Date(Date.parse(iso) + (useUTC ? 0 : KST_OFFSET_MS)).toISOString().slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  }
  return Date.parse(iso) >= Date.now() - (PERIOD_DAYS[period] ?? Infinity) * 86_400_000;
};
