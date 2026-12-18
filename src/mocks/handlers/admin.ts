import { http, HttpResponse } from 'msw/http';

import { DEMO_ADMIN_LOGIN } from '@/constants/demo';
import { DASHBOARD_PERIODS } from '@/constants/dashboard';
import { analyzeGraph, type AdminGraph } from '@/lib/admin/graph';
import { searchAdminCompanies } from '@/lib/admin/search';
import { adminSearchCriteriaSchema, type AdminDashboard } from '@/schema/admin';

import { getDb } from '../db';
import { PERIOD_MONTHS } from '../schemas';
import type { MockCompany, MockConnection, MockDb } from '../types';
import {
  api,
  currentConnection,
  errorResponse,
  getSessionCompany,
  identityValidity,
  liveSession,
  newSessionTimes,
  partnerRelationOf,
  SESSION_MAX_AGE,
} from './utils';

// Separate from the company cookie so an operator session can never be read as a company session.
const ADMIN_COOKIE = 'asc_mock_admin_session';
const COOKIE_ATTRS = 'Path=/; HttpOnly; SameSite=Lax';

/** Operator sign-in the mock accepts: ASC_ADMIN_LOGIN_ID and ASC_ADMIN_LOGIN_PASSWORD, else the demo account
 * (this mock serves only local and demo environments) unless ASC_DEMO_ADMIN=0 turns it off. */
export const adminLogin = () => {
  const loginId = process.env.ASC_ADMIN_LOGIN_ID;
  const password = process.env.ASC_ADMIN_LOGIN_PASSWORD;
  if (loginId && password) return { loginId, password };
  return process.env.ASC_DEMO_ADMIN === '0' ? null : DEMO_ADMIN_LOGIN;
};

export const isAdminLogin = (id: string, password: string) => {
  const login = adminLogin();
  return login !== null && login.loginId === id.trim() && login.password === password;
};

const readAdminToken = (request: Request) =>
  request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === ADMIN_COOKIE)?.[1] || null;

export const toAdminSession = (loginId: string) => ({ kind: 'admin' as const, admin: { id: 'admin', loginId } });

/** Starts an operator session and returns its Set-Cookie value. */
export const adminSessionCookie = (db: MockDb, loginId: string) => {
  const token = crypto.randomUUID();
  db.adminSessions.set(token, { loginId, ...newSessionTimes(db.adminSessions) });
  return `${ADMIN_COOKIE}=${token}; ${COOKIE_ATTRS}; Max-Age=${SESSION_MAX_AGE}`;
};

export const clearAdminCookie = () => `${ADMIN_COOKIE}=; ${COOKIE_ATTRS}; Max-Age=0`;

export const revokeAdminSession = (request: Request, db: MockDb = getDb()) => {
  const token = readAdminToken(request);
  if (token) db.adminSessions.delete(token);
};

const getAdminSession = (request: Request, db: MockDb) => liveSession(db.adminSessions, readAdminToken(request));

/** Returns 401 without an operator session, or 403 when only a company is signed in. */
const requireAdmin = (request: Request, db: MockDb) => {
  if (getAdminSession(request, db)) return null;
  if (getSessionCompany(request, db)) return errorResponse(403, 'FORBIDDEN');
  return errorResponse(401, 'UNAUTHENTICATED');
};

const live = (c: MockConnection) => !c.disconnectedAt;

/** One current connection per company pair, as the company pages see it. */
const currentConnections = (db: MockDb) =>
  db.connections.filter((conn) => currentConnection(db, conn.requesterId, conn.receiverId) === conn);

const requestCounts = (db: MockDb, companyId: string) => {
  const mine = db.connections.filter((c) => c.requesterId === companyId || c.receiverId === companyId);
  return {
    sent: mine.filter((c) => c.status === 'REQUESTED' && c.requesterId === companyId).length,
    received: mine.filter((c) => c.status === 'REQUESTED' && c.receiverId === companyId).length,
    rejected: mine.filter((c) => c.status === 'REJECTED' && !c.disconnectedAt).length,
  };
};

const toAdminCompany = (db: MockDb, c: MockCompany) => ({
  id: c.id,
  name: c.name,
  country: c.country ?? null,
  registeredAt: c.registeredAt ?? null,
  disclosure: c.disclosure ?? null,
  requests: requestCounts(db, c.id),
});

// Same rule as the company network map: the customer is whoever asked for data first, else whoever asked to connect.
const toLink = (db: MockDb, conn: MockConnection) => {
  const pair = [conn.requesterId, conn.receiverId];
  const fromData = db.dataRequests.some(
    (r) => r.status !== 'CANCELLED' && pair.includes(r.requesterId) && pair.includes(r.supplierId),
  );
  const customerIsReceiver = partnerRelationOf(db, conn.requesterId, conn.receiverId) === 'CUSTOMER';
  return {
    id: conn.id,
    supplierId: customerIsReceiver ? conn.requesterId : conn.receiverId,
    customerId: customerIsReceiver ? conn.receiverId : conn.requesterId,
    status: conn.status as 'CONNECTED' | 'REQUESTED',
    directionBasis: fromData ? ('DATA_REQUEST' as const) : ('CONNECTION_REQUEST' as const),
    since: conn.status === 'CONNECTED' ? (conn.decidedAt ?? conn.createdAt) : conn.createdAt,
  };
};

const dashboardOf = (db: MockDb): AdminDashboard => {
  const ids = new Set(db.companies.map((c) => c.id));
  return {
    generatedAt: new Date().toISOString(),
    companies: db.companies.map((c) => toAdminCompany(db, c)),
    links: currentConnections(db)
      .filter(
        (c) =>
          live(c) &&
          (c.status === 'CONNECTED' || c.status === 'REQUESTED') &&
          ids.has(c.requesterId) &&
          ids.has(c.receiverId),
      )
      .map((c) => toLink(db, c)),
  };
};

const historyStatus = (c: MockConnection) => (c.disconnectedAt ? 'DISCONNECTED' : c.status);

/** What changed from `start` to now: new companies, the net change in connected companies, and new requests. */
const periodChanges = (graph: AdminGraph, start: Date) => {
  const after = (at: string | null) => at !== null && new Date(at) >= start;
  const connectedBefore = new Set(
    graph.links.filter((l) => !after(l.since)).flatMap((l) => [l.supplierId, l.customerId]),
  );
  return {
    joined: [...graph.companies.values()].filter((c) => after(c.registeredAt)).length,
    connected: graph.stats.connected - connectedBefore.size,
    requested: graph.requests.filter((r) => after(r.since)).length,
  };
};

/** Read-only operator routes. They never return contact, business or identifier values. */
export const adminHandlers = [
  http.get(api('/admin/session'), ({ request }) => {
    const db = getDb();
    const session = getAdminSession(request, db);
    if (!session) return requireAdmin(request, db) ?? errorResponse(401, 'UNAUTHENTICATED');
    return HttpResponse.json(toAdminSession(session.loginId));
  }),

  http.get(api('/admin/dashboard'), ({ request }) => {
    const db = getDb();
    const denied = requireAdmin(request, db);
    if (denied) return denied;
    return HttpResponse.json(dashboardOf(db));
  }),

  http.get(api('/admin/dashboard/summary'), ({ request }) => {
    const db = getDb();
    const denied = requireAdmin(request, db);
    if (denied) return denied;
    const asked = new URL(request.url).searchParams.getAll('period');
    const period = DASHBOARD_PERIODS.find((p) => p === (asked[0] ?? '6m'));
    if (!period || asked.length > 1) return errorResponse(400, 'INVALID_INPUT');
    const data = dashboardOf(db);
    const graph = analyzeGraph(data);
    const start = new Date(data.generatedAt);
    start.setUTCMonth(start.getUTCMonth() - PERIOD_MONTHS[period]);
    return HttpResponse.json({
      generatedAt: data.generatedAt,
      period,
      totals: graph.stats,
      changes: periodChanges(graph, start),
    });
  }),

  http.get(api('/admin/network/search'), ({ request }) => {
    const db = getDb();
    const denied = requireAdmin(request, db);
    if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const criteria = adminSearchCriteriaSchema.safeParse({
      name: params.get('name') ?? '',
      countries: params.getAll('country'),
      connectionStatus: params.get('connectionStatus') ?? undefined,
    });
    if (!criteria.success || params.getAll('name').length > 1 || params.getAll('connectionStatus').length > 1) {
      return errorResponse(400, 'INVALID_INPUT');
    }
    const ids = new Set(db.companies.map((company) => company.id));
    const links = currentConnections(db)
      .filter((c) => c.status === 'CONNECTED' && live(c) && ids.has(c.requesterId) && ids.has(c.receiverId))
      .map((c) => ({ supplierId: c.requesterId, customerId: c.receiverId, status: c.status }));
    return HttpResponse.json(searchAdminCompanies(db.companies, links, criteria.data));
  }),

  http.get(api('/admin/companies/:id'), ({ request, params }) => {
    const db = getDb();
    const denied = requireAdmin(request, db);
    if (denied) return denied;
    const company = db.companies.find((c) => c.id === params.id);
    if (!company) return errorResponse(404, 'NOT_FOUND', 'The company could not be found.');
    const history = db.connections
      .filter((c) => c.requesterId === company.id || c.receiverId === company.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .flatMap((c) => {
        const partnerId = c.requesterId === company.id ? c.receiverId : c.requesterId;
        const partner = db.companies.find((p) => p.id === partnerId);
        if (!partner) return [];
        return [
          {
            connectionId: c.id,
            partnerId,
            partnerName: partner.name,
            status: historyStatus(c),
            direction: c.requesterId === company.id ? ('SENT' as const) : ('RECEIVED' as const),
            at: c.disconnectedAt ?? c.decidedAt ?? c.createdAt,
          },
        ];
      });
    return HttpResponse.json({
      ...toAdminCompany(db, company),
      identifierStatus: company.identifierStatus,
      validity: identityValidity(company),
      history,
    });
  }),
];
