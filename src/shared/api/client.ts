import type { ZodType } from 'zod';

import { isErrorCode, type ErrorCode } from '@/shared/api/errorCode';
import { API_BASE_URL, loginPath, ROUTES } from '@/shared/config';

/** Failure categories used to distinguish transport, HTTP, and validation errors. */
export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'validation';

const READ_TIMEOUT_MS = 20_000;
const WRITE_TIMEOUT_MS = 35_000;

/** API failure with a transport or validation category and optional server status and code. */
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status: number | null,
    readonly code: ErrorCode | null,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiRequestOptions<T> = Omit<RequestInit, 'body'> & {
  schema: ZodType<T>;
  body?: unknown;
  skipAuthRedirect?: boolean;
};

const AUTH_FREE_PATHS = [ROUTES.login, ROUTES.signup, '/invite/'];

const redirectToLogin = () => {
  if (typeof window === 'undefined') return;
  const { pathname, search } = window.location;
  if (AUTH_FREE_PATHS.some((p) => pathname.startsWith(p))) return;
  window.location.assign(loginPath(`${pathname}${search}`));
};

const readErrorCode = async (response: Response): Promise<ErrorCode | null> => {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === 'object' && 'code' in data && isErrorCode(data.code)) {
      return data.code;
    }
  } catch {
    // Preserve the HTTP failure when a proxy responds with a non-JSON error page.
  }
  return null;
};

/**
 * Sends a same-origin request and validates the decoded response.
 *
 * @param path - The route relative to the API base path.
 * @returns The schema-parsed response, with an HTTP 204 supplied to the schema as null.
 * @remarks
 * Queries do not pass React Query's `signal`: a remount right after the first mount would cancel the first request,
 * and the API finishes a cancelled read anyway.
 * An unauthorized browser request can trigger navigation to sign-in unless the caller suppresses it.
 *
 * @throws {@link ApiError}
 * The request failed or the response did not match the supplied schema.
 */
export async function apiRequest<T>(
  path: string,
  { schema, body, skipAuthRedirect = false, headers, signal, ...init }: ApiRequestOptions<T>,
): Promise<T> {
  const reads = !init.method || init.method === 'GET';
  const timeout = AbortSignal.timeout(reads ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError')
      throw new ApiError('timeout', null, null, 'Request timed out');
    throw new ApiError('network', null, null, error instanceof Error ? error.message : 'Network error');
  }

  if (!response.ok) {
    const code = await readErrorCode(response);
    if (response.status === 401 && !skipAuthRedirect) redirectToLogin();
    throw new ApiError('http', response.status, code, `Request failed: ${response.status}`);
  }

  let data: unknown = null;
  try {
    if (response.status !== 204) data = await response.json();
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError')
      throw new ApiError('timeout', null, null, 'Response timed out');
    throw new ApiError('validation', response.status, null, 'Response is not JSON');
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ApiError('validation', response.status, null, parsed.error.message);
  }
  return parsed.data;
}
