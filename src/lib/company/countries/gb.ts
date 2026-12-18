import { compact } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

/** Companies House company number: 8 digits, or 2 letters + 6 digits (no check digit) */
export const gb: BusinessNumberRule = {
  example: '01234567',
  normalize: compact,
  issue: shape(/^(\d{8}|[A-Z]{2}\d{6})$/),
  source: null,
};
