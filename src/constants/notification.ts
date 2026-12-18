export const NOTIFICATION_KIND = [
  'IDENTIFIER_RESULT',
  'INVITED_SUPPLIER_IDENTIFIER_RESULT',
  'CONNECTION_REQUEST_RECEIVED',
  'CONNECTION_RESULT',
  'DATA_REQUEST_RECEIVED',
  'VERIFICATION_RESULT',
  'CONNECTION_ENDED',
  'EXTENSION_REQUESTED',
  'EXTENSION_RESULT',
  'DATA_SUBMITTED',
  'DATA_ITEMS_ADDED',
  'IDENTITY_EXPIRING',
  'IDENTIFIER_RECHECK_NOTICE',
  'DATA_REQUEST_CANCELLED',
  'DATA_REQUEST_UPDATED',
  'DATA_RETURNED',
  'IDENTITY_RENEW_REQUIRED',
] as const;
export type NotificationKind = (typeof NOTIFICATION_KIND)[number];

export const NOTIFICATION_CATEGORY_TONE = {
  CONNECTION_REQUEST: 'pending',
  CONNECTION_ACCEPTED: 'success',
  CONNECTION_NEEDS_INFO: 'caution',
  CONNECTION_REJECTED: 'danger',
  IDENTIFIER_VERIFIED: 'success',
  IDENTIFIER_FAILED: 'danger',
  DATA_REQUEST: 'pending',
  DATA_VERIFIED: 'success',
  DATA_MISMATCH: 'danger',
  DATA_SUBMITTED: 'info',
  DATA_RETURNED: 'caution',
  ONBOARDING_APPROVED: 'success',
  CONNECTION_ENDED: 'danger',
  CONNECTION_REQUEST_ENDED: 'neutral',
  EXTENSION_REQUEST: 'pending',
  EXTENSION_APPROVED: 'success',
  EXTENSION_REJECTED: 'danger',
  IDENTITY: 'caution',
  OTHER: 'neutral',
} as const;
export type NotificationCategory = keyof typeof NOTIFICATION_CATEGORY_TONE;

export function notificationType(category: NotificationCategory) {
  if (category.startsWith('CONNECTION_')) return 'connection';
  if (category.startsWith('IDENTI')) return 'identity';
  if (category.startsWith('EXTENSION_')) return 'extension';
  if (category.startsWith('DATA_') || category === 'ONBOARDING_APPROVED') return 'data';
  return 'notice';
}

export const notificationCategory = (kind: NotificationKind, result: string | null): NotificationCategory => {
  switch (kind) {
    case 'CONNECTION_REQUEST_RECEIVED':
      return 'CONNECTION_REQUEST';
    case 'CONNECTION_RESULT':
      return result === 'CONNECTED' || result === 'INVITE_CONNECTED'
        ? 'CONNECTION_ACCEPTED'
        : result === 'NEEDS_INFO'
          ? 'CONNECTION_NEEDS_INFO'
          : 'CONNECTION_REJECTED';
    case 'IDENTIFIER_RESULT':
    case 'INVITED_SUPPLIER_IDENTIFIER_RESULT':
      return result === 'VERIFIED' ? 'IDENTIFIER_VERIFIED' : 'IDENTIFIER_FAILED';
    case 'DATA_REQUEST_RECEIVED':
    case 'DATA_ITEMS_ADDED':
    case 'DATA_REQUEST_UPDATED':
    case 'DATA_REQUEST_CANCELLED':
      return 'DATA_REQUEST';
    case 'DATA_RETURNED':
      return 'DATA_RETURNED';
    case 'DATA_SUBMITTED':
      return 'DATA_SUBMITTED';
    case 'CONNECTION_ENDED':
      return result?.startsWith('REQUEST_') ? 'CONNECTION_REQUEST_ENDED' : 'CONNECTION_ENDED';
    case 'EXTENSION_REQUESTED':
      return 'EXTENSION_REQUEST';
    case 'EXTENSION_RESULT':
      return result === 'APPROVED' ? 'EXTENSION_APPROVED' : 'EXTENSION_REJECTED';
    case 'IDENTITY_EXPIRING':
    case 'IDENTITY_RENEW_REQUIRED':
    case 'IDENTIFIER_RECHECK_NOTICE':
      return 'IDENTITY';
    case 'VERIFICATION_RESULT':
      return result === 'MISMATCH' ? 'DATA_MISMATCH' : result === 'APPROVED' ? 'ONBOARDING_APPROVED' : 'DATA_VERIFIED';
    default:
      return 'OTHER';
  }
};
