import { adminHandlers } from './admin';
import { authHandlers } from './auth';
import { businessNumberHandlers } from './businessNumber';
import { chatHandlers } from './chat';
import { companyHandlers } from './company';
import { connectionHandlers } from './connection';
import { dataRequestHandlers } from './dataRequest';
import { inviteHandlers } from './invite';
import { healthHandlers } from './health';
import { identifierHandlers } from './identifier';
import { networkHandlers } from './network';
import { notificationHandlers } from './notification';

/** Server-side MSW routes registered by the Next.js catch-all API handler. */
export const handlers = [
  ...healthHandlers,
  ...authHandlers,
  ...adminHandlers,
  ...inviteHandlers,
  ...businessNumberHandlers,
  ...companyHandlers,
  ...identifierHandlers,
  ...notificationHandlers,
  ...networkHandlers,
  ...connectionHandlers,
  ...dataRequestHandlers,
  ...chatHandlers,
];
