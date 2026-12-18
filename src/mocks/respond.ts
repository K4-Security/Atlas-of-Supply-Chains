import { getResponse } from 'msw';

import { getDb } from './db';
import { handlers } from './handlers';
import { settleDueIdentifiers } from './handlers/identifier';
import { settleDueNotices } from './handlers/notification';
import { errorResponse } from './handlers/utils';

// The only requests that may send multipart/form-data instead of JSON.
const UPLOAD_ROUTES = new Set(['POST /api/identifiers/vlei/validate', 'PUT /api/companies/me/identifiers/items/VLEI']);

const crossSite = (request: Request) =>
  ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site') ?? '') &&
  request.headers.get('sec-fetch-mode') !== 'navigate';

const wrongMediaType = async (request: Request) => {
  if (request.method === 'GET') return false;
  const mediaType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (mediaType === 'application/json') return false;
  if (mediaType === 'multipart/form-data' && UPLOAD_ROUTES.has(`${request.method} ${new URL(request.url).pathname}`))
    return false;
  return (await request.clone().arrayBuffer()).byteLength > 0;
};

const answer = async (request: Request): Promise<Response> => {
  if (crossSite(request)) return errorResponse(403, 'CROSS_SITE_REQUEST');
  if (await wrongMediaType(request)) return errorResponse(400, 'INVALID_INPUT');
  settleDueIdentifiers(getDb());
  settleDueNotices(getDb());
  return (
    (await getResponse(handlers, request, { baseUrl: new URL(request.url).origin })) ?? errorResponse(404, 'NOT_FOUND')
  );
};

/**
 * Answers an API request from the mock handlers, with the request checks and headers the Go API applies to every route.
 *
 * @remarks
 * HEAD runs the GET handler and drops the body. The Go rate limit is left out: the mock cannot tell callers apart,
 * so one shared budget would lock out everyone using the same demo server.
 */
export const mockResponse = async (request: Request): Promise<Response> => {
  const head = request.method === 'HEAD';
  const response = await answer(head ? new Request(request.url, { headers: request.headers }) : request);
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  headers.append('Vary', 'Cookie');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Request-ID', request.headers.get('x-request-id') || `asc-${crypto.randomUUID()}`);
  return new Response(head ? null : response.body, { status: response.status, headers });
};
