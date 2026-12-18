import type { ErrorCode } from '@/shared/api/errorCode';

const TIMEOUT_MS = 30_000;

// Hop-by-hop headers belong to one connection. Accept-Encoding is dropped because fetch decodes the body itself.
const REQUEST_SKIP = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
  'proxy-connection',
  'te',
  'trailer',
  // The Go API can read the client IP from these, so a browser must not be able to set them.
  'x-client-ip',
  'x-real-ip',
]);
const RESPONSE_SKIP = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'content-encoding',
  'set-cookie',
  'te',
  'trailer',
]);
const EMPTY_STATUS = new Set([101, 204, 205, 304]);

const failure = (status: number, code: ErrorCode, message: string) =>
  Response.json({ code, message }, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Reads `API_BACKEND_ORIGIN` as an origin without a path.
 *
 * @returns The origin, `null` when the variable is empty (mock mode), or an Error for an invalid value.
 */
export const backendOrigin = (): string | null | Error => {
  const raw = process.env.API_BACKEND_ORIGIN?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:')
      return new Error('API_BACKEND_ORIGIN must use http or https');
    return url.origin;
  } catch {
    return new Error('API_BACKEND_ORIGIN is not a valid URL');
  }
};

/**
 * Forwards an `/api/*` request to the Go API unchanged and returns its answer unchanged.
 *
 * @remarks
 * Method, path, query, body, cookies, every `Set-Cookie` header and the status pass through. When the Go API cannot be
 * reached the caller gets 502 `BACKEND_UNAVAILABLE` (504 `BACKEND_TIMEOUT` after 30 seconds); the mock is never used.
 * `X-Client-IP` and `X-Real-IP` are dropped. `X-Forwarded-For` passes through, so the edge in front must overwrite it.
 */
export const proxyToBackend = async (request: Request, origin: string): Promise<Response> => {
  const incoming = new URL(request.url);
  const target = `${origin}${incoming.pathname}${incoming.search}`;
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!REQUEST_SKIP.has(key)) headers.set(key, value);
  });
  if (!headers.has('x-forwarded-host')) headers.set('x-forwarded-host', incoming.host);
  if (!headers.has('x-forwarded-proto')) headers.set('x-forwarded-proto', incoming.protocol.replace(':', ''));
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  let upstream: Response;
  let body: ArrayBuffer | null;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // The connection can still drop or time out while the body is read.
    body = EMPTY_STATUS.has(upstream.status) || request.method === 'HEAD' ? null : await upstream.arrayBuffer();
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError')
      return failure(504, 'BACKEND_TIMEOUT', 'The API server did not answer in time.');
    return failure(502, 'BACKEND_UNAVAILABLE', 'The API server cannot be reached.');
  }
  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!RESPONSE_SKIP.has(key)) out.set(key, value);
  });
  for (const cookie of upstream.headers.getSetCookie()) out.append('set-cookie', cookie);
  return new Response(body, { status: upstream.status, statusText: upstream.statusText, headers: out });
};

/** Answers a misconfigured `API_BACKEND_ORIGIN` without falling back to the mock. */
export const misconfigured = (error: Error) => failure(502, 'BACKEND_MISCONFIGURED', error.message);
