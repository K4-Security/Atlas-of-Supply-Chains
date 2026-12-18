import { mockResponse } from '@/mocks/respond';

import { backendOrigin, misconfigured, proxyToBackend } from './proxy';

/**
 * Answers same-origin API requests from the Go API when `API_BACKEND_ORIGIN` is set, otherwise from the mock API.
 *
 * @remarks
 * With an origin set, every request goes to Go and a failure is reported as an error, never answered by the mock.
 * Without one, a production server answers 502 unless `ASC_ALLOW_MOCK=1`, so a missing setting never serves demo data.
 * Otherwise MSW resolves requests in-process against JSON-seeded state and settles due identifier checks first.
 *
 * @param request - The incoming request, whose origin is used to match relative MSW paths.
 * @returns The Go or mock response, or a JSON 404 when no mock handler matches.
 */
const handle = async (request: Request): Promise<Response> => {
  const origin = backendOrigin();
  if (origin instanceof Error) return misconfigured(origin);
  if (origin) return proxyToBackend(request, origin);
  // TODO(demo): ASC_ALLOW_MOCK=1 serves the mock API and its demo sign-ins from a production build.
  if (process.env.NODE_ENV === 'production' && process.env.ASC_ALLOW_MOCK !== '1')
    return misconfigured(new Error('API_BACKEND_ORIGIN is required in production'));
  return mockResponse(request);
};

export { handle as GET, handle as HEAD, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
