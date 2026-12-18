import { HttpResponse } from 'msw/http';
import type { ZodType } from 'zod';

import type { PartnerRelation } from '@/constants/connection';
import {
  IDENTIFIER_ITEM,
  type IdentityValidity,
  type IdentifierItem,
  type IdentifierItemResult,
} from '@/constants/identifier';
import type { ErrorCode } from '@/shared/api/errorCode';

import { getDb } from '../db';
import { ERROR_MESSAGE } from '../errorMessages';
import type { MockCompany, MockDataItem, MockDataRequest, MockDb } from '../types';

export const api = (path: string) => `/api${path}`;

/** Returns the current item result, treating elapsed passing checks as expired without mutating the stored item. */
export const itemResult = (company: MockCompany, item: IdentifierItem): IdentifierItemResult => {
  const state = company.identifierItems[item];
  return state.result === 'PASSED' && state.expiresAt && Date.parse(state.expiresAt) < Date.now()
    ? 'EXPIRED'
    : state.result;
};

/** Summarizes current item validity. Returns null before registration or while verification is pending. */
export const identityValidity = (company: MockCompany): IdentityValidity | null => {
  if (company.identifierStatus === 'VERIFYING' || company.identifierStatus === 'UNREGISTERED') return null;
  const results = IDENTIFIER_ITEM.map((item) => itemResult(company, item));
  return results.includes('PASSED') && !results.includes('FAILED') && !results.includes('EXPIRED')
    ? 'VALID'
    : 'INVALID';
};

/** Returns a conflict response when the partner lacks a valid verification, otherwise null. */
export const partnerBlocked = (db: MockDb, partnerId: string) => {
  const partner = db.companies.find((c) => c.id === partnerId);
  if (partner?.identifierStatus !== 'VERIFIED') return errorResponse(409, 'PARTNER_IDENTIFIER_VERIFICATION_REQUIRED');
  return identityValidity(partner) === 'VALID' ? null : errorResponse(409, 'PARTNER_IDENTITY_EXPIRED');
};

/** Returns a permission error for the caller or a conflict for the partner when either lacks a valid identity. */
export const connectBlocked = (me: MockCompany, partner: MockCompany | undefined) => {
  if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
  if (identityValidity(me) !== 'VALID') return errorResponse(403, 'IDENTITY_EXPIRED');
  if (partner?.identifierStatus !== 'VERIFIED') return errorResponse(409, 'PARTNER_IDENTIFIER_VERIFICATION_REQUIRED');
  return identityValidity(partner) === 'VALID' ? null : errorResponse(409, 'PARTNER_IDENTITY_EXPIRED');
};

/** Creates the shared mock error payload with the message the Go API sends for the code. */
export const errorResponse = (status: number, code: ErrorCode, message = ERROR_MESSAGE[code] ?? code) =>
  HttpResponse.json({ code, message }, { status });

// Use a separate cookie name so the mock and Go API can share a host without replacing each other's sessions.
const SESSION_COOKIE = 'asc_mock_session';
const COOKIE_ATTRS = 'Path=/; HttpOnly; SameSite=Lax';
const SESSION_IDLE_MS = 2 * 60 * 60 * 1000;
const SESSION_MAX_MS = 12 * 60 * 60 * 1000;
export const SESSION_MAX_AGE = SESSION_MAX_MS / 1000;

type SessionTimes = { startedAt: number; expiresAt: number };

/** Starts the idle and absolute limits both session kinds share, after dropping ended sessions from the table. */
export const newSessionTimes = (sessions: Map<string, SessionTimes>): SessionTimes => {
  const now = Date.now();
  for (const [token, session] of sessions) if (session.expiresAt <= now) sessions.delete(token);
  return { startedAt: now, expiresAt: now + SESSION_IDLE_MS };
};

/** Finds a live session and slides its idle timeout up to the absolute limit; an ended session is removed. */
export const liveSession = <T extends SessionTimes>(sessions: Map<string, T>, token: string | null): T | null => {
  const session = token ? sessions.get(token) : undefined;
  if (!token || !session) return null;
  const now = Date.now();
  if (session.expiresAt <= now) {
    sessions.delete(token);
    return null;
  }
  session.expiresAt = Math.min(now + SESSION_IDLE_MS, session.startedAt + SESSION_MAX_MS);
  return session;
};

const readSession = (request: Request): string | null => {
  const pair = request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === SESSION_COOKIE);
  return pair?.[1] || null;
};

/** Checks whether a session cookie was supplied, regardless of whether the session is valid. */
export const hasSessionCookie = (request: Request) => readSession(request) !== null;

/** Resolves a mock session to its company and removes expired sessions on access. */
export const getSessionCompany = (request: Request, db: MockDb = getDb()): MockCompany | null => {
  const session = liveSession(db.sessions, readSession(request));
  return session ? (db.companies.find((c) => c.id === session.companyId) ?? null) : null;
};

export const revokeSession = (request: Request, db: MockDb = getDb()) => {
  const token = readSession(request);
  if (token) db.sessions.delete(token);
};

/** Replaces the existing session, discards expired sessions, and returns the new Set-Cookie value. */
export const sessionCookie = (request: Request, db: MockDb, companyId: string) => {
  revokeSession(request, db);
  const token = crypto.randomUUID();
  db.sessions.set(token, { companyId, ...newSessionTimes(db.sessions) });
  return `${SESSION_COOKIE}=${token}; ${COOKIE_ATTRS}; Max-Age=${SESSION_MAX_AGE}`;
};

export const clearSessionCookie = () => `${SESSION_COOKIE}=; ${COOKIE_ATTRS}; Max-Age=0`;

export const toMe = (company: MockCompany) => ({
  kind: 'company' as const,
  user: { id: company.id, email: company.email },
  company: {
    id: company.id,
    name: company.name,
    roles: company.roles,
    identifierStatus: company.identifierStatus,
    validity: identityValidity(company),
    disclosure: company.disclosure ?? null,
  },
});

/** Returns the authenticated mock company or a 401 response suitable for returning from a handler. */
export const requireMyCompany = (request: Request, db: MockDb = getDb()) =>
  getSessionCompany(request, db) ?? errorResponse(401, 'UNAUTHENTICATED');

export const toCompanyRef = (company: MockCompany) => ({
  id: company.id,
  name: company.name,
  did: company.identifiers.did ?? null,
  identifierStatus: company.identifierStatus,
  validity: identityValidity(company),
  businessVerified: company.businessCheck?.result === 'VERIFIED',
});

/** Prefers a non-rejected connection for the company pair, then falls back to the latest rejection. */
export const currentConnection = (db: MockDb, a: string, b: string) => {
  const pair = db.connections.filter(
    (c) => (c.requesterId === a && c.receiverId === b) || (c.requesterId === b && c.receiverId === a),
  );
  return (
    pair.find((c) => c.status !== 'REJECTED') ?? pair.sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0] ?? null
  );
};

/** Derives roles from the earliest active or completed data request, falling back to the connection requester. */
export const partnerRelationOf = (db: MockDb, meId: string, otherId: string): PartnerRelation => {
  const pair = [meId, otherId];
  const first = db.dataRequests
    .filter((r) => r.status !== 'CANCELLED' && pair.includes(r.requesterId) && pair.includes(r.supplierId))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const customerId = first?.requesterId ?? currentConnection(db, meId, otherId)?.requesterId;
  return customerId === otherId ? 'CUSTOMER' : 'SUPPLIER';
};

/** Returns a matching company name, falling back to the supplied label or null. */
export const companyName = (db: MockDb, id: string, fallback?: string) =>
  db.companies.find((c) => c.id === id)?.name ?? fallback ?? null;

/** Returns the parsed request body or an API error response when JSON or schema validation fails. */
export const readBody = async <T>(request: Request, schema: ZodType<T>): Promise<T | Response> => {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(400, 'INVALID_INPUT');
  }
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : errorResponse(400, 'INVALID_INPUT');
};

/** Reads a vLEI credential request: the JSON file as multipart `file`, or a JSON body, like the Go API.
 * `extra` names the one other upload value the schema takes. */
export const readCredentialBody = async <T>(
  request: Request,
  schema: ZodType<T>,
  extra: 'lei' | 'fileName',
): Promise<T | Response> => {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data'))
    return readBody(request, schema);
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return errorResponse(400, 'INVALID_INPUT');
  const parsed = schema.safeParse({
    credential: await file.text(),
    [extra]: extra === 'fileName' ? file.name : form?.get('lei') || undefined,
  });
  return parsed.success ? parsed.data : errorResponse(400, 'INVALID_INPUT');
};

/** Projects a supplier item into the requester view using the submitted snapshot, keeping draft values private. */
export const requesterItem = (item: MockDataItem): MockDataItem =>
  item.submitted
    ? { ...item, ...item.submitted }
    : {
        ...item,
        status: 'MISSING',
        method: undefined,
        value: undefined,
        reason: undefined,
        updatedAt: undefined,
        resubmissionCount: 0,
      };
export const requesterItems = (req: MockDataRequest) => req.items.map(requesterItem);
