export const BUSINESS_NUMBER_ISSUE = ['FORMAT', 'CHECK_DIGIT'] as const;
export type BusinessNumberIssue = (typeof BUSINESS_NUMBER_ISSUE)[number];
export const BUSINESS_CHECK_SOURCE = ['NTS', 'VIES'] as const;
export type BusinessCheckSource = (typeof BUSINESS_CHECK_SOURCE)[number];

/** Country-specific normalization, validation, and optional registry association. */
export type BusinessNumberRule = {
  example: string;
  normalize: (value: string) => string;
  /** Format and check digit of a normalized value */
  issue: (normalized: string) => BusinessNumberIssue | null;
  /** Official source behind the verification step; null means format checks only */
  source: BusinessCheckSource | null;
};

/** FORMAT when the pattern fails, CHECK_DIGIT when the pattern passes but the check fails */
export const shape =
  (re: RegExp, check?: (value: string) => boolean) =>
  (value: string): BusinessNumberIssue | null =>
    !re.test(value) ? 'FORMAT' : check && !check(value) ? 'CHECK_DIGIT' : null;
