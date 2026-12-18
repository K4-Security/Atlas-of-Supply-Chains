import type { RequestStatus } from '@/constants/onboarding';

export type ChangeDirection = 'up' | 'down' | 'same';
export type Change = { direction: ChangeDirection; percent: number; arrow: '▲' | '▼' | '–' };

export const compareChange = (current: number, previous: number): Change => {
  const diff = current - previous;
  if (diff === 0) return { direction: 'same', percent: 0, arrow: '–' };
  const percent = previous > 0 ? Math.round((Math.abs(diff) / previous) * 100) : diff > 0 ? 100 : 0;
  return diff < 0 ? { direction: 'down', percent, arrow: '▼' } : { direction: 'up', percent, arrow: '▲' };
};

export const REFERENCE_STATUS = ['APPROVED', 'PENDING', 'REJECTED'] as const;
export type ReferenceStatus = (typeof REFERENCE_STATUS)[number];

/** Maps request records to dashboard totals, counting cancelled requests and submissions awaiting resend as rejected. */
export const referenceStatus = (req: {
  status: RequestStatus;
  submittedAt?: string | null;
  returned?: unknown;
}): ReferenceStatus => {
  if (req.status === 'APPROVED') return 'APPROVED';
  if (req.status === 'CANCELLED' || (req.returned && !req.submittedAt)) return 'REJECTED';
  return 'PENDING';
};
