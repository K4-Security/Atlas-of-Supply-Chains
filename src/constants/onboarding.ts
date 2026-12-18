export const DATA_STATUS = ['MISSING', 'VERIFYING', 'MISMATCH', 'DONE'] as const;
export type DataStatus = (typeof DATA_STATUS)[number];

export const DATA_METHOD = ['LINK'] as const;
export type DataMethod = (typeof DATA_METHOD)[number];
export const isHttpsLink = (value: string) => {
  const text = value.trim();
  if (/\s/.test(text) || !URL.canParse(text)) return false;
  const url = new URL(text);
  return url.protocol === 'https:' && /^[^.]+(\.[^.]+)+$/.test(url.hostname);
};

export const SAMPLE_DATA_ITEMS = [
  'CARBON_FOOTPRINT',
  'MATERIAL_COMPOSITION',
  'ORIGIN_CERTIFICATE',
  'RECYCLED_CONTENT',
  'SAFETY_DATA_SHEET',
  'CODE_OF_CONDUCT',
] as const;
export type SampleDataItem = (typeof SAMPLE_DATA_ITEMS)[number];
export const REQUEST_ITEMS_MAX = 30;
export const ITEM_NAME_MAX = 100;
export const LINK_MAX = 2000;
export const SAMPLE_CHIPS = [
  'CARBON_FOOTPRINT',
  'MATERIAL_COMPOSITION',
  'ORIGIN_CERTIFICATE',
] as const satisfies readonly SampleDataItem[];

export const DUE_DEFAULT_DAYS = 14;
const toDay = (date: Date) => date.toISOString().slice(0, 10);
export const today = (now = new Date()) => toDay(now);
const addCalendarDays = (date: string, days: number) => {
  const calendar = new Date(`${date}T00:00:00Z`);
  calendar.setUTCDate(calendar.getUTCDate() + days);
  return toDay(calendar);
};
export const nextDay = (date: string) => addCalendarDays(date, 1);
/** Returns midnight UTC immediately after the due date, in epoch milliseconds. */
export const deadlineAt = (date: string) => Date.parse(`${nextDay(date)}T00:00:00Z`);
export const isBeforeDeadline = (date: string, now = Date.now()) => now < deadlineAt(date);
/** Computes the latest permitted extension date relative to the supplied day. */
export const maxExtensionDate = (now = new Date()) => {
  const yearLater = new Date(`${today(now)}T00:00:00Z`);
  const month = yearLater.getUTCMonth();
  yearLater.setUTCFullYear(yearLater.getUTCFullYear() + 1);
  if (yearLater.getUTCMonth() !== month) yearLater.setUTCDate(0);
  return toDay(yearLater);
};
/** Uses the current due date as the base when it is still ahead, otherwise today. */
export const dueBase = (dueDate: string | null, now = new Date()) =>
  dueDate && dueDate > today(now) ? dueDate : today(now);
export const dueAfter = (days: number, now = new Date()) => addCalendarDays(today(now), days);
export type ExtensionDateIssue = 'INVALID' | 'NOT_LATER' | 'PAST' | 'TOO_FAR';
/** Returns the first extension date constraint violated, or null for a permitted date. */
export const extensionDateIssue = (until: string, dueDate: string, now = new Date()): ExtensionDateIssue | null => {
  const calendar = new Date(`${until}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || Number.isNaN(calendar.getTime()) || toDay(calendar) !== until)
    return 'INVALID';
  if (until <= dueDate) return 'NOT_LATER';
  if (until < today(now)) return 'PAST';
  return until > maxExtensionDate(now) ? 'TOO_FAR' : null;
};
export const EXTENSION_STATUS = ['REQUESTED', 'APPROVED', 'REJECTED', 'CLOSED'] as const;
export type ExtensionStatus = (typeof EXTENSION_STATUS)[number];

export const REQUEST_STATUS = ['OPEN', 'APPROVED', 'CANCELLED'] as const;
export type RequestStatus = (typeof REQUEST_STATUS)[number];

/** Steps a request moves through; a cancelled request leaves the steps. */
export const REQUEST_PROGRESS = ['REQUESTED', 'SUBMITTED', 'APPROVED'] as const;
export const REQUEST_STAGE = [...REQUEST_PROGRESS, 'CANCELLED'] as const;
/** User-visible stage combining request and submission state. */
export type RequestStage = (typeof REQUEST_STAGE)[number];

export const DATA_REQUEST_DIRECTION = ['SENT', 'RECEIVED'] as const;
export type DataRequestDirection = (typeof DATA_REQUEST_DIRECTION)[number];

export const requestStage = (req: { status: RequestStatus; submittedAt?: string | null }): RequestStage => {
  if (req.status !== 'OPEN') return req.status;
  return req.submittedAt ? 'SUBMITTED' : 'REQUESTED';
};

export type SubmitBlocker = 'LOCKED' | 'SUBMITTED' | 'REQUIRED_MISSING' | 'MISMATCH' | 'VERIFYING';
/** Returns the rule that prevents submission, or null when submission is allowed. */
export const submitBlocker = (req: {
  status: RequestStatus;
  submittedAt?: string | null;
  items: { status: DataStatus; required: boolean }[];
}): SubmitBlocker | null => {
  if (req.status !== 'OPEN') return 'LOCKED';
  if (req.submittedAt) return 'SUBMITTED';
  if (req.items.some((i) => i.status === 'VERIFYING')) return 'VERIFYING';
  if (req.items.some((i) => i.status === 'MISMATCH')) return 'MISMATCH';
  if (req.items.some((i) => i.required && i.status !== 'DONE')) return 'REQUIRED_MISSING';
  return null;
};
