import { http, HttpResponse } from 'msw/http';

import { api } from './utils';

/** Same as the Go API's `GET /api/health` (no sign-in needed), so a mock run answers every documented path. */
export const healthHandlers = [http.get(api('/health'), () => HttpResponse.json({ status: 'ok' }))];
