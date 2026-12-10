import { getResponse } from 'msw';

import { getDb } from '@/mocks/db';
import { handlers } from '@/mocks/handlers';
import { settleDueIdentifiers } from '@/mocks/handlers/identifier';
import { errorResponse } from '@/mocks/handlers/utils';

/**
 * Dispatches same-origin API requests to the registered MSW handlers.
 *
 * @remarks
 * The Next.js server owns the route. MSW resolves requests in-process against JSON-seeded state.
 * Each request settles due identifier checks before dispatching.
 *
 * @param request - The incoming request, whose origin is used to match relative MSW paths.
 * @returns The matched handler response, or a JSON 404 when no handler matches.
 */
const handle = async (request: Request): Promise<Response> => {
  settleDueIdentifiers(getDb());
  const response = await getResponse(handlers, request, { baseUrl: new URL(request.url).origin });
  if (!response) return errorResponse(404, 'NOT_FOUND');
  return new Response(response.body, { status: response.status, headers: response.headers });
};

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
